"use server"

import { refresh, updateTag } from "next/cache"
import { appUrl } from "@/config/env"
import { requireAdminAal2 as adminAal2 } from "@/features/super-admin/guard"
import { PLANS_TAG } from "@/features/marketing/queries"
import { invalidatePublicRestaurant } from "@/features/public-page/invalidate"
import { ensureAccountForEmail } from "@/features/team/accounts"
import { inviteEmail } from "@/features/team/emails"
import { z } from "zod"
import { type ActionResult, zodFieldErrors } from "@/lib/action-result"
import { sendEmail } from "@/lib/email"
import { friendlyDbError } from "@/lib/errors"
import { createClient } from "@/lib/supabase/server"
import type { Json } from "@/types/database"
import {
  addOwnerSchema,
  categorySchema,
  contactStatusSchema,
  createRestaurantSchema,
  endSubscriptionSchema,
  grantAdminSchema,
  planSchema,
  revokeAdminSchema,
  setStatusSchema,
  setSubscriptionSchema,
} from "./schemas"

const ADMIN_REQUIRED: ActionResult = { ok: false, error: "Admin verification required." }

export async function saveCategory(input: unknown): Promise<ActionResult> {
  const parsed = categorySchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  }
  if (!(await requireAdminAal2())) return ADMIN_REQUIRED
  const { id, slug, name, sortOrder, isActive } = parsed.data
  const supabase = await createClient()
  const { error } = id
    ? await supabase.from("business_categories").update({ name, sort_order: sortOrder, is_active: isActive }).eq("id", id)
    : await supabase.from("business_categories").insert({ slug, name, sort_order: sortOrder, is_active: isActive })
  if (error)
    return {
      ok: false,
      error: error.code === "23505" ? "That category slug already exists." : friendlyDbError(error, "admin.category"),
    }
  refresh()
  return { ok: true, message: id ? "Category saved." : "Category added." }
}

/** Contact inbox: mark a request handled / new again (RLS: super admins only). */
export async function setContactStatus(input: unknown): Promise<ActionResult> {
  const parsed = contactStatusSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  if (!(await requireAdminAal2())) return ADMIN_REQUIRED
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("contact_requests")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.id)
    .select("id")
    .maybeSingle()
  if (error) return { ok: false, error: friendlyDbError(error, "admin.contact") }
  if (!data) return { ok: false, error: "Message not found." }
  refresh()
  return { ok: true, message: parsed.data.status === "handled" ? "Marked as handled." : "Moved back to new." }
}

export async function savePlan(input: unknown): Promise<ActionResult> {
  const parsed = planSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  }
  if (!(await requireAdminAal2())) return ADMIN_REQUIRED
  const { id, slug, name, description, price, billingPeriod, priceYearly, limits, v2Limits, features, isActive, sortOrder } =
    parsed.data
  const supabase = await createClient()
  // Keys this form didn't show (V2 limits while their feature is off, keys added later) keep their
  // stored value; shown keys are replaced, and a blank one removed (unlimited).
  let stored: Record<string, Json> = {}
  if (id) {
    const { data: current } = await supabase.from("plans").select("limits").eq("id", id).maybeSingle()
    stored = (current?.limits ?? {}) as Record<string, Json>
  }
  const shown = { ...limits, ...Object.fromEntries(Object.entries(v2Limits).filter(([, v]) => v !== undefined)) }
  const kept = Object.fromEntries(Object.entries(stored).filter(([k]) => !(k in shown)))
  const cleanLimits: Record<string, Json> = { ...kept, ...Object.fromEntries(Object.entries(shown).filter(([, v]) => v !== null)) }
  const values = {
    name,
    description,
    price_minor: price,
    price_yearly_minor: priceYearly,
    billing_period: billingPeriod,
    limits: cleanLimits,
    features,
    is_active: isActive,
    sort_order: sortOrder,
  }
  const { error } = id
    ? await supabase.from("plans").update(values).eq("id", id)
    : await supabase.from("plans").insert({ ...values, slug })
  if (error)
    return { ok: false, error: error.code === "23505" ? "That plan slug already exists." : friendlyDbError(error, "admin.plan") }
  updateTag(PLANS_TAG) // /pricing shows the change immediately
  refresh()
  return { ok: true, message: id ? "Plan saved." : "Plan added." }
}

const SET_SUB_ERRORS: Record<string, string> = {
  renewal_date_required: "Set a renewal date for this status.",
  invalid_status: "Choose a valid status.",
  invalid_limits: "Limits must be whole numbers of 0 or more.",
  plan_not_found: "That plan no longer exists.",
  restaurant_not_found: "Restaurant not found.",
}

/**
 * Manual billing control (V1 has no payment gateway): plan, status, renewal date and optional
 * custom limits, updated in place and audited by the RPC. Reactivate = status active + a new date.
 */
export async function setSubscription(input: unknown): Promise<ActionResult> {
  const parsed = setSubscriptionSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  }
  if (!(await requireAdminAal2())) return ADMIN_REQUIRED
  const d = parsed.data
  const custom = d.useCustomLimits ? Object.fromEntries(Object.entries(d.limits).filter(([, v]) => v !== undefined)) : null
  if (d.useCustomLimits && Object.keys(custom ?? {}).length === 0) {
    return { ok: false, error: "Enter at least one custom limit, or turn custom limits off." }
  }
  const supabase = await createClient()
  const { error } = await supabase.rpc("admin_set_subscription", {
    p_restaurant: d.restaurantId,
    p_plan: d.planId,
    p_status: d.status,
    // The renewal date ends at midnight Pakistan time.
    p_renews_at: d.renewsOn ? `${d.renewsOn}T23:59:59+05:00` : undefined,
    p_custom_limits: custom ?? undefined,
    p_clear_custom_limits: !d.useCustomLimits,
    p_note: d.note || undefined,
  })
  if (error) {
    const known = SET_SUB_ERRORS[error.message]
    return { ok: false, error: known ?? friendlyDbError(error, "admin.subscription.set") }
  }
  const { data: restaurant } = await supabase.from("restaurants").select("slug").eq("id", d.restaurantId).maybeSingle()
  invalidatePublicRestaurant(d.restaurantId, [restaurant?.slug])
  refresh()
  return { ok: true, message: "Subscription updated." }
}

export async function endSubscription(input: unknown): Promise<ActionResult> {
  const parsed = endSubscriptionSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  if (!(await requireAdminAal2())) return ADMIN_REQUIRED
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("restaurant_subscriptions")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.subscriptionId)
    .eq("restaurant_id", parsed.data.restaurantId)
    .select("id")
    .maybeSingle()
  if (error) return { ok: false, error: friendlyDbError(error, "admin.subscription.status") }
  if (!data) return { ok: false, error: "Subscription not found." }
  invalidatePublicRestaurant(parsed.data.restaurantId)
  refresh()
  return { ok: true, message: "Subscription ended." }
}

const extendTrialSchema = z.object({
  restaurantId: z.uuid(),
  days: z.coerce.number().int().min(1).max(365),
  reason: z.string().trim().min(3, "Document the reason.").max(500),
})

/** Extend an active trial — documented reason required (spec §12). */
export async function extendTrial(input: unknown): Promise<ActionResult> {
  const parsed = extendTrialSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  }
  const admin = await requireAdminAal2()
  if (!admin) return ADMIN_REQUIRED
  const supabase = await createClient()
  const { error } = await supabase.rpc("admin_extend_trial", {
    p_restaurant: parsed.data.restaurantId,
    p_days: parsed.data.days,
    p_reason: parsed.data.reason,
  })
  if (error) {
    if (error.message === "no_active_trial") return { ok: false, error: "This restaurant has no active trial." }
    return { ok: false, error: friendlyDbError(error, "admin.trial") }
  }
  invalidatePublicRestaurant(parsed.data.restaurantId)
  refresh()
  return { ok: true, message: `Trial extended by ${parsed.data.days} days.` }
}

export async function addOwner(input: unknown): Promise<ActionResult<{ emailed: boolean; loginUrl: string }>> {
  const parsed = addOwnerSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Enter a valid email.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  }
  if (!(await requireAdminAal2())) return ADMIN_REQUIRED
  const account = await ensureAccountForEmail(parsed.data.email)
  if ("error" in account) return { ok: false, error: account.error }
  const supabase = await createClient()
  const { error } = await supabase.rpc("admin_add_owner", {
    p_restaurant: parsed.data.restaurantId,
    p_user: account.userId,
  })
  if (error) return { ok: false, error: friendlyDbError(error, "admin.add_owner") }
  const { data: restaurant } = await supabase.from("restaurants").select("name").eq("id", parsed.data.restaurantId).single()
  const { sent } = await sendEmail(
    inviteEmail({ to: parsed.data.email, restaurantName: restaurant?.name ?? "a restaurant", role: "owner", invitedBy: null }),
  )
  refresh()
  return {
    ok: true,
    data: { emailed: sent, loginUrl: `${appUrl}/login` },
    message: sent ? "Owner invited by email." : "Owner added. Share the sign-in link with them.",
  }
}

export async function grantAdmin(input: unknown): Promise<ActionResult> {
  const parsed = grantAdminSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Enter a valid email.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  }
  if (!(await requireAdminAal2())) return ADMIN_REQUIRED
  const account = await ensureAccountForEmail(parsed.data.email)
  if ("error" in account) return { ok: false, error: account.error }
  const supabase = await createClient()
  const { error } = await supabase.rpc("admin_set_platform_admin", { p_user: account.userId, p_grant: true })
  if (error) return { ok: false, error: friendlyDbError(error, "admin.grant") }
  refresh()
  return {
    ok: true,
    message: `${parsed.data.email} is now a platform admin. They must set up an authenticator app on first visit.`,
  }
}

export async function revokeAdmin(input: unknown): Promise<ActionResult> {
  const parsed = revokeAdminSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  if (!(await requireAdminAal2())) return ADMIN_REQUIRED
  const supabase = await createClient()
  const { error } = await supabase.rpc("admin_set_platform_admin", { p_user: parsed.data.userId, p_grant: false })
  if (error) return { ok: false, error: friendlyDbError(error, "admin.revoke") }
  refresh()
  return { ok: true, message: "Admin access removed." }
}

// Not exported: every export of a "use server" file is a callable endpoint.
async function requireAdminAal2() {
  return adminAal2()
}

export type CreateRestaurantResult = ActionResult<{ restaurantId: string; emailed: boolean; loginUrl: string }>

export async function createRestaurant(input: unknown): Promise<CreateRestaurantResult> {
  const parsed = createRestaurantSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  }
  const admin = await requireAdminAal2()
  if (!admin) return { ok: false, error: "Admin verification required." }
  const { name, slug, categoryId, ownerEmail, ownerName, phone, city, address, approve } = parsed.data

  const supabase = await createClient()
  const { data: taken } = await supabase.from("restaurants").select("id").eq("slug", slug).maybeSingle()
  if (taken) return { ok: false, error: "That web address is already taken.", fieldErrors: { slug: "Already taken." } }

  const account = await ensureAccountForEmail(ownerEmail, ownerName)
  if ("error" in account) return { ok: false, error: account.error }

  const { data: restaurantId, error } = await supabase.rpc("admin_create_restaurant", {
    p_name: name,
    p_slug: slug,
    p_category: categoryId,
    p_owner: account.userId,
    p_phone: phone ?? undefined,
    p_city: city ?? undefined,
    p_address: address ?? undefined,
    p_approve: approve,
  })
  if (error || !restaurantId) {
    return {
      ok: false,
      error: friendlyDbError(error, "admin.create_restaurant"),
      fieldErrors: error?.code === "23505" ? { slug: "Already taken." } : undefined,
    }
  }

  const { sent } = await sendEmail(inviteEmail({ to: ownerEmail, restaurantName: name, role: "owner", invitedBy: null }))
  refresh()
  return {
    ok: true,
    data: { restaurantId, emailed: sent, loginUrl: `${appUrl}/login` },
    message: sent ? `Created. Invitation emailed to ${ownerEmail}.` : "Created. Share the sign-in link with the owner.",
  }
}

export async function setRestaurantStatus(input: unknown): Promise<ActionResult> {
  const parsed = setStatusSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  const admin = await requireAdminAal2()
  if (!admin) return { ok: false, error: "Admin verification required." }

  const supabase = await createClient()
  const { error } = await supabase.rpc("admin_set_restaurant_status", {
    p_restaurant: parsed.data.restaurantId,
    p_status: parsed.data.status,
    p_reason: parsed.data.reason ?? undefined,
  })
  if (error) return { ok: false, error: friendlyDbError(error, "admin.status") }

  // Suspensions must take the public page offline immediately.
  const { data: restaurant } = await supabase.from("restaurants").select("slug").eq("id", parsed.data.restaurantId).maybeSingle()
  invalidatePublicRestaurant(parsed.data.restaurantId, [restaurant?.slug])
  refresh()
  return { ok: true, message: "Status updated." }
}
