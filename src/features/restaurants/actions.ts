"use server"

import { refresh } from "next/cache"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { z } from "zod"
import { requireUser } from "@/features/auth/session"
import { invalidatePublicRestaurant } from "@/features/public-page/invalidate"
import { type ActionResult, zodFieldErrors } from "@/lib/action-result"
import { isRestaurantImageUrl } from "@/lib/cloudinary"
import { friendlyDbError } from "@/lib/errors"
import { alreadyCreated, idFor, isRepeatInsert } from "@/lib/idempotency"
import { createClient } from "@/lib/supabase/server"
import { ACTIVE_RESTAURANT_COOKIE } from "./context"
import { getMyRestaurants } from "./queries"
import { branchSchema, restaurantProfileSchema } from "./schemas"

/** Verifies the caller is an active owner/manager of the restaurant. */
async function requireManagerOf(restaurantId: string) {
  const user = await requireUser()
  const memberships = await getMyRestaurants(user.id)
  const membership = memberships.find((m) => m.restaurant.id === restaurantId)
  if (!membership || !["owner", "manager"].includes(membership.role)) return null
  return { user, membership }
}

export async function switchRestaurant(formData: FormData) {
  const restaurantId = z.uuid().safeParse(formData.get("restaurantId"))
  const user = await requireUser()
  if (restaurantId.success) {
    const memberships = await getMyRestaurants(user.id)
    if (memberships.some((m) => m.restaurant.id === restaurantId.data)) {
      ;(await cookies()).set(ACTIVE_RESTAURANT_COOKIE, restaurantId.data, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
      })
    }
  }
  redirect("/dashboard")
}

export async function updateRestaurantProfile(input: unknown): Promise<ActionResult> {
  const parsed = restaurantProfileSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  }
  const data = parsed.data
  const access = await requireManagerOf(data.restaurantId)
  if (!access) return { ok: false, error: "You don't have permission to edit this restaurant." }

  for (const [field, url] of [
    ["logoUrl", data.logoUrl],
    ["coverUrl", data.coverUrl],
  ] as const) {
    if (url && !isRestaurantImageUrl(url, data.restaurantId)) {
      return { ok: false, error: "Upload images with the uploader.", fieldErrors: { [field]: "Invalid image." } }
    }
  }

  const supabase = await createClient()
  const { data: updated, error } = await supabase
    .from("restaurants")
    .update({
      name: data.name,
      slug: data.slug,
      description: data.description,
      category_id: data.categoryId,
      phone: data.phone,
      email: data.email,
      website: data.website,
      address: data.address,
      city: data.city,
      google_maps_url: data.googleMapsUrl,
      google_review_url: data.googleReviewUrl,
      logo_url: data.logoUrl,
      cover_url: data.coverUrl,
      ...(data.isPublished === undefined ? {} : { is_published: data.isPublished }),
    })
    .eq("id", data.restaurantId)
    .select("id")
    .maybeSingle()

  if (error) {
    const message = friendlyDbError(error, "restaurant.update")
    return {
      ok: false,
      error: message,
      fieldErrors: error.code === "23505" ? { slug: "Already taken." } : undefined,
    }
  }
  if (!updated) return { ok: false, error: "This restaurant can't be edited right now (it may be suspended)." }

  invalidatePublicRestaurant(data.restaurantId, [access.membership.restaurant.slug, data.slug])
  refresh()
  return { ok: true, message: "Profile saved." }
}

const publishSchema = z.object({ restaurantId: z.uuid(), published: z.boolean() })

/** The Publish switch on the profile page: saves on its own, right away. */
export async function setRestaurantPublished(input: unknown): Promise<ActionResult> {
  const parsed = publishSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  const { restaurantId, published } = parsed.data
  const access = await requireManagerOf(restaurantId)
  if (!access) return { ok: false, error: "You don't have permission to edit this restaurant." }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from("restaurants")
    .update({ is_published: published })
    .eq("id", restaurantId)
    .select("id")
    .maybeSingle()
  if (error) return { ok: false, error: friendlyDbError(error, "restaurant.update") }
  if (!data) return { ok: false, error: "This restaurant can't be edited right now (it may be suspended)." }

  invalidatePublicRestaurant(restaurantId, [access.membership.restaurant.slug])
  refresh()
  return { ok: true, message: published ? "Profile published." : "Profile hidden from guests." }
}

export async function saveBranch(input: unknown): Promise<ActionResult> {
  const parsed = branchSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  }
  const { restaurantId, branchId, requestId, ...fields } = parsed.data
  const access = await requireManagerOf(restaurantId)
  if (!access) return { ok: false, error: "You don't have permission to manage branches." }

  const supabase = await createClient()
  const repeat = !branchId && (await alreadyCreated(supabase, "restaurant_branches", requestId))
  const values = { name: fields.name, address: fields.address, city: fields.city, phone: fields.phone }
  const { error } = repeat
    ? { error: null }
    : branchId
      ? await supabase.from("restaurant_branches").update(values).eq("id", branchId).eq("restaurant_id", restaurantId)
      : await supabase.from("restaurant_branches").insert({ ...values, ...idFor(requestId), restaurant_id: restaurantId })

  if (error && !isRepeatInsert(error, "restaurant_branches")) return { ok: false, error: friendlyDbError(error, "branch.save") }
  invalidatePublicRestaurant(restaurantId, [access.membership.restaurant.slug])
  refresh()
  return { ok: true, message: branchId ? "Branch updated." : "Branch added." }
}

const branchActiveSchema = z.object({
  restaurantId: z.uuid(),
  branchId: z.uuid(),
  active: z.boolean(),
})

export async function setBranchActive(input: unknown): Promise<ActionResult> {
  const parsed = branchActiveSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  const { restaurantId, branchId, active } = parsed.data
  const access = await requireManagerOf(restaurantId)
  if (!access) return { ok: false, error: "You don't have permission to manage branches." }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from("restaurant_branches")
    .update({ is_active: active })
    .eq("id", branchId)
    .eq("restaurant_id", restaurantId)
    .eq("is_default", false) // the main branch always stays active
    .select("id")
    .maybeSingle()
  if (error) return { ok: false, error: friendlyDbError(error, "branch.active") }
  if (!data) return { ok: false, error: "The main branch can't be deactivated." }
  invalidatePublicRestaurant(restaurantId, [access.membership.restaurant.slug])
  refresh()
  return { ok: true, message: active ? "Branch activated." : "Branch deactivated." }
}

const branchDeleteSchema = z.object({ restaurantId: z.uuid(), branchId: z.uuid() })

/** Removes a non-main branch. The RPC re-checks owner/manager and refuses the main branch. */
export async function deleteBranch(input: unknown): Promise<ActionResult> {
  const parsed = branchDeleteSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  const { restaurantId, branchId } = parsed.data
  const access = await requireManagerOf(restaurantId)
  if (!access) return { ok: false, error: "You don't have permission to manage branches." }

  const supabase = await createClient()
  const { error } = await supabase.rpc("delete_branch", { p_restaurant: restaurantId, p_branch: branchId })
  if (error) {
    if (error.code === "23514") return { ok: false, error: "The main branch can't be removed." }
    if (error.code === "P0002") return { ok: false, error: "This branch no longer exists." }
    return { ok: false, error: friendlyDbError(error, "branch.delete") }
  }
  invalidatePublicRestaurant(restaurantId, [access.membership.restaurant.slug])
  refresh()
  return { ok: true, message: "Branch removed." }
}
