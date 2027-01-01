"use server"

import { randomInt } from "node:crypto"
import { refresh } from "next/cache"
import { cookies } from "next/headers"
import { generateCode } from "@/features/access-points/code"
import { accessPointUrl } from "@/features/access-points/queries"
import { requireUser } from "@/features/auth/session"
import { invalidatePublicRestaurant } from "@/features/public-page/invalidate"
import { ACTIVE_RESTAURANT_COOKIE } from "@/features/restaurants/context"
import { getMyRestaurants } from "@/features/restaurants/queries"
import { type ActionResult, zodFieldErrors } from "@/lib/action-result"
import { isRestaurantImageUrl } from "@/lib/cloudinary"
import { friendlyDbError } from "@/lib/errors"
import { rateLimit } from "@/lib/security/rate-limit"
import { createClient } from "@/lib/supabase/server"
import { placeSchema, restaurantIdSchema, reviewLinkSchema, tableCodesSchema } from "./schemas"
import { slugCandidates, tableLabel, tableNumber } from "./setup"

/*
 * Owner setup (/onboarding). Every save goes to the real café straight away, so leaving halfway keeps
 * what was done. Menu, Wi-Fi and hours use their own features' actions.
 */

const DENIED: ActionResult<never> = { ok: false, error: "You don't have permission to edit this restaurant." }
const LOCKED: ActionResult<never> = { ok: false, error: "This restaurant can't be edited right now (it may be suspended)." }

async function requireManagerOf(restaurantId: string) {
  const user = await requireUser("/onboarding")
  const membership = (await getMyRestaurants(user.id)).find((m) => m.restaurant.id === restaurantId)
  return membership && ["owner", "manager"].includes(membership.role) ? { user, restaurant: membership.restaurant } : null
}

const REGISTER_ERRORS: Record<string, string> = {
  limit_reached: "You've registered the maximum number of restaurants. Contact Mooko to add more.",
}

/** Creates the café on the first save (live, on a 30-day trial), then updates its name, city and logo. */
export async function savePlace(input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = placeSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  }
  const { restaurantId, name, city, logoUrl } = parsed.data
  if (!restaurantId) return createPlace(name, city)

  const access = await requireManagerOf(restaurantId)
  if (!access) return DENIED
  if (logoUrl && !isRestaurantImageUrl(logoUrl, restaurantId)) return { ok: false, error: "Upload the logo with the uploader." }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from("restaurants")
    .update({ name, city, ...(logoUrl === undefined ? {} : { logo_url: logoUrl }) })
    .eq("id", restaurantId)
    .select("id")
    .maybeSingle()
  if (error) return { ok: false, error: friendlyDbError(error, "setup.place") }
  if (!data) return LOCKED
  invalidatePublicRestaurant(restaurantId, [access.restaurant.slug])
  refresh()
  return { ok: true, data: { id: restaurantId } }
}

async function createPlace(name: string, city: string | null): Promise<ActionResult<{ id: string }>> {
  const user = await requireUser("/onboarding")
  const supabase = await createClient()

  // The answer to the first try got lost (slow network, double tap): that café, not a second one.
  const { data: repeat } = await supabase
    .from("restaurants")
    .select("id")
    .eq("created_by", user.id)
    .eq("name", name)
    .gte("created_at", new Date(Date.now() - 2 * 60_000).toISOString())
    .limit(1)
    .maybeSingle()
  let id = repeat?.id ?? null

  if (!id) {
    if (!(await rateLimit(`register-restaurant:${user.id}`, 10, 60 * 60))) {
      return { ok: false, error: "Too many attempts. Please try again later." }
    }
    const random = () => randomInt(36 ** 3, 36 ** 4).toString(36)
    // The last two only differ in their random ending, so a taken address never stops a sign-up.
    for (const slug of [...slugCandidates(name, city ?? "", random()), ...slugCandidates(name, "", random()).slice(-1)]) {
      const { data, error } = await supabase.rpc("register_restaurant", {
        p_name: name,
        p_slug: slug,
        p_city: city ?? "",
        p_phone: "",
        p_address: "",
      })
      if (!error) {
        id = String(data)
        invalidatePublicRestaurant(id, [slug])
        break
      }
      if (error.code !== "23505") {
        return { ok: false, error: REGISTER_ERRORS[error.message] ?? friendlyDbError(error, "register") }
      }
    }
  }
  if (!id) return { ok: false, error: "We couldn't make a web address from that name. Try a slightly different one." }

  ;(await cookies()).set(ACTIVE_RESTAURANT_COOKIE, id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  })
  refresh()
  return { ok: true, data: { id } }
}

type Codes = { id: string; number: number; code: string; active: boolean }[]

/** The café's numbered table codes, one per number (a switched-on one first). */
async function tableCodes(restaurantId: string): Promise<{ codes: Codes; any: boolean } | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("access_points")
    .select("id, code, label, is_active")
    .eq("restaurant_id", restaurantId)
    .eq("kind", "qr")
    .order("is_active", { ascending: false })
    .order("created_at")
  if (error) {
    console.error("[setup] load codes failed", error.code, error.message)
    return null
  }
  const codes: Codes = []
  for (const row of data) {
    const number = tableNumber(row.label)
    if (number && !codes.some((c) => c.number === number)) codes.push({ id: row.id, number, code: row.code, active: row.is_active })
  }
  return { codes, any: data.some((r) => r.is_active) }
}

async function addTables(restaurantId: string, userId: string, numbers: number[]) {
  const supabase = await createClient()
  // One insert: all of them or, over the plan's limit, none.
  return supabase
    .from("access_points")
    .insert(
      numbers.map((n) => ({
        restaurant_id: restaurantId,
        code: generateCode(),
        label: tableLabel(n),
        kind: "qr",
        destination: "profile",
        created_by: userId,
      })),
    )
    .select("id, code, label")
}

const CODES_FAILED: ActionResult<never> = { ok: false, error: "We couldn't make your QR code. Please try again." }

/** The code for the test scan is Table 1's own, so the test checks exactly what will be printed. */
export async function ensureTestCode(input: unknown): Promise<ActionResult> {
  const parsed = restaurantIdSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  const access = await requireManagerOf(parsed.data.restaurantId)
  if (!access) return DENIED
  const existing = await tableCodes(parsed.data.restaurantId)
  if (!existing) return CODES_FAILED
  if (!existing.any) {
    const { error } = await addTables(parsed.data.restaurantId, access.user.id, [1])
    if (error) return { ok: false, error: friendlyDbError(error, "setup.test_code") }
  }
  refresh()
  return { ok: true }
}

/** A code for each of tables 1 to N: keeps the ones that exist, makes the missing ones. */
export async function makeTableCodes(input: unknown): Promise<ActionResult<{ number: number; url: string }[]>> {
  const parsed = tableCodesSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the number of tables." }
  const { restaurantId, tables } = parsed.data
  const access = await requireManagerOf(restaurantId)
  if (!access) return DENIED
  const existing = await tableCodes(restaurantId)
  if (!existing) return CODES_FAILED

  const wanted = Array.from({ length: tables }, (_, i) => i + 1)
  const codes = existing.codes.filter((c) => c.number <= tables)
  // A card that is about to be printed has to work.
  const off = codes.filter((c) => !c.active).map((c) => c.id)
  if (off.length) {
    const supabase = await createClient()
    const { error } = await supabase.from("access_points").update({ is_active: true }).eq("restaurant_id", restaurantId).in("id", off)
    if (error) return { ok: false, error: friendlyDbError(error, "setup.tables_on") }
  }
  const missing = wanted.filter((n) => !codes.some((c) => c.number === n))
  if (missing.length) {
    const { data, error } = await addTables(restaurantId, access.user.id, missing)
    if (error) return { ok: false, error: friendlyDbError(error, "setup.tables") }
    for (const row of data) codes.push({ id: row.id, number: tableNumber(row.label)!, code: row.code, active: true })
  }
  refresh()
  return {
    ok: true,
    data: codes
      .sort((a, b) => a.number - b.number)
      .map((c) => ({ number: c.number, url: accessPointUrl(access.restaurant.slug, c.code) })),
  }
}

/** The one field from the dashboard checklist; the full profile form stays the place for the rest. */
export async function saveReviewLink(input: unknown): Promise<ActionResult> {
  const parsed = reviewLinkSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the link." }
  const access = await requireManagerOf(parsed.data.restaurantId)
  if (!access) return DENIED
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("restaurants")
    .update({ google_review_url: parsed.data.url })
    .eq("id", parsed.data.restaurantId)
    .select("id")
    .maybeSingle()
  if (error) return { ok: false, error: friendlyDbError(error, "setup.review_link") }
  if (!data) return LOCKED
  invalidatePublicRestaurant(parsed.data.restaurantId, [access.restaurant.slug])
  refresh()
  return { ok: true, message: "Google review link saved." }
}
