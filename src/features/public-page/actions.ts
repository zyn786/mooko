"use server"

import { refresh } from "next/cache"
import { requireManagerOf } from "@/features/restaurants/guard"
import { type ActionResult, zodFieldErrors } from "@/lib/action-result"
import { encryptSecret } from "@/lib/crypto"
import { friendlyDbError } from "@/lib/errors"
import { createClient } from "@/lib/supabase/server"
import { invalidatePublicRestaurant } from "./invalidate"
import {
  hoursFormSchema,
  normalizeSocial,
  SOCIAL_LABELS,
  SOCIAL_PLATFORMS,
  sectionsSchema,
  socialLinksSchema,
  wifiSchema,
} from "./schemas"

const DENIED: ActionResult = { ok: false, error: "You don't have permission to edit this restaurant." }

export async function saveOpeningHours(input: unknown): Promise<ActionResult> {
  const parsed = hoursFormSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the hours." }
  const access = await requireManagerOf(parsed.data.restaurantId)
  if (!access) return DENIED

  const supabase = await createClient()
  const { data, error } = await supabase
    .from("restaurants")
    .update({ opening_hours: parsed.data.hours })
    .eq("id", parsed.data.restaurantId)
    .select("id")
    .maybeSingle()
  if (error) return { ok: false, error: friendlyDbError(error, "hours.save") }
  if (!data) return { ok: false, error: "This restaurant can't be edited right now." }

  invalidatePublicRestaurant(parsed.data.restaurantId, [access.membership.restaurant.slug])
  refresh()
  return { ok: true, message: "Opening hours saved." }
}

export async function saveSections(input: unknown): Promise<ActionResult> {
  const parsed = sectionsSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  const access = await requireManagerOf(parsed.data.restaurantId)
  if (!access) return DENIED

  const supabase = await createClient()
  const { data, error } = await supabase
    .from("restaurants")
    .update({ section_visibility: parsed.data.sections })
    .eq("id", parsed.data.restaurantId)
    .select("id")
    .maybeSingle()
  if (error) return { ok: false, error: friendlyDbError(error, "sections.save") }
  if (!data) return { ok: false, error: "This restaurant can't be edited right now." }

  invalidatePublicRestaurant(parsed.data.restaurantId, [access.membership.restaurant.slug])
  refresh()
  return { ok: true, message: "Page sections saved." }
}

export async function saveSocialLinks(input: unknown): Promise<ActionResult> {
  const parsed = socialLinksSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  const { restaurantId, links } = parsed.data
  const access = await requireManagerOf(restaurantId)
  if (!access) return DENIED

  const fieldErrors: Record<string, string> = {}
  const upserts: { restaurant_id: string; platform: string; url: string; sort_order: number }[] = []
  const removals: string[] = []
  SOCIAL_PLATFORMS.forEach((platform, index) => {
    const raw = links[platform]?.trim() ?? ""
    if (!raw) return removals.push(platform)
    const url = normalizeSocial(platform, raw)
    if (!url) {
      fieldErrors[platform] =
        platform === "whatsapp"
          ? "Enter a WhatsApp number (e.g. 0300 1234567) or a wa.me link."
          : `Enter a ${SOCIAL_LABELS[platform]} link or @handle.`
      return
    }
    upserts.push({ restaurant_id: restaurantId, platform, url, sort_order: index })
  })
  if (Object.keys(fieldErrors).length) return { ok: false, error: "Check the highlighted links.", fieldErrors }

  // One transaction: removals, updates and inserts all apply or none do.
  const supabase = await createClient()
  const { error } = await supabase.rpc("save_social_links", {
    p_restaurant: restaurantId,
    p_links: upserts.map(({ platform, url, sort_order }) => ({ platform, url, sort_order })),
    p_remove: removals,
  })
  if (error) return { ok: false, error: friendlyDbError(error, "socials.save") }
  invalidatePublicRestaurant(restaurantId, [access.membership.restaurant.slug])
  refresh()
  return { ok: true, message: "Social links saved." }
}

export async function saveWifi(input: unknown): Promise<ActionResult> {
  const parsed = wifiSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  }
  const { restaurantId, ssid, password, security, isVisible } = parsed.data
  const access = await requireManagerOf(restaurantId)
  if (!access) return DENIED

  const supabase = await createClient()
  const { data: existing, error: readError } = await supabase
    .from("restaurant_wifi")
    .select("id, password_ciphertext")
    .eq("restaurant_id", restaurantId)
    .is("branch_id", null)
    .maybeSingle()
  if (readError) return { ok: false, error: friendlyDbError(readError, "wifi.read") }

  let ciphertext: string | null
  if (security === "nopass") ciphertext = null
  else if (password) ciphertext = encryptSecret(password, restaurantId)
  else if (existing?.password_ciphertext) ciphertext = existing.password_ciphertext
  else return { ok: false, error: "Enter the Wi-Fi password.", fieldErrors: { password: "Required." } }

  const values = { ssid, security, is_visible: isVisible, password_ciphertext: ciphertext }
  const { error } = existing
    ? await supabase.from("restaurant_wifi").update(values).eq("id", existing.id)
    : await supabase.from("restaurant_wifi").insert({ ...values, restaurant_id: restaurantId })
  if (error) return { ok: false, error: friendlyDbError(error, "wifi.save") }

  invalidatePublicRestaurant(restaurantId, [access.membership.restaurant.slug])
  refresh()
  return { ok: true, message: "Wi-Fi saved." }
}

export async function removeWifi(input: unknown): Promise<ActionResult> {
  const parsed = hoursFormSchema.pick({ restaurantId: true }).safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  const access = await requireManagerOf(parsed.data.restaurantId)
  if (!access) return DENIED

  const supabase = await createClient()
  const { error } = await supabase
    .from("restaurant_wifi")
    .delete()
    .eq("restaurant_id", parsed.data.restaurantId)
    .is("branch_id", null)
  if (error) return { ok: false, error: friendlyDbError(error, "wifi.remove") }

  invalidatePublicRestaurant(parsed.data.restaurantId, [access.membership.restaurant.slug])
  refresh()
  return { ok: true, message: "Wi-Fi removed." }
}
