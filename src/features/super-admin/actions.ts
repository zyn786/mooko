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
import {
  addOwnerSchema,
  assignPlanSchema,
  categorySchema,
  contactStatusSchema,
  createRestaurantSchema,
  endSubscriptionSchema,
  grantAdminSchema,
  planSchema,
  revokeAdminSchema,
  setStatusSchema,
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
  if (error) return { ok: false, error: error.code === "23505" ? "That category slug already exists." : friendlyDbError(error, "admin.category") }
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
  const { id, slug, name, description, price, billingPeriod, priceYearly, limits, features, isActive, sortOrder } = parsed.data
  const cleanLimits = Object.fromEntries(Object.entries(limits).filter(([, v]) => v !== null))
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
  const supabase = await createClient()
  const { error } = id
    ? await supabase.from("plans").update(values).eq("id", id)
    : await supabase.from("plans").insert({ ...values, slug })
  if (error) return { ok: false, error: error.code === "23505" ? "That plan slug already exists." : friendlyDbError(error, "admin.plan") }
  updateTag(PLANS_TAG) // /pricing shows the change immediately
  refresh()
  return { ok: true, message: id ? "Plan saved." : "Plan added." }
}

/** Replaces the restaurant's current subscription (the old one is marked cancelled). */
export async function assignPlan(input: unknown): Promise<ActionResult> {
  const parsed = assignPlanSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  }
  const admin = await requireAdminAal2()
  if (!admin) return ADMIN_REQUIRED
  const { restaurantId, planId, status, endsAt, notes } = parsed.data
  const supabase = await createClient()
  const { error: endError } = await supabase
    .from("restaurant_subscriptions")
    .update({ status: "cancelled", ends_at: new Date().toISOString().slice(0, 10) })
    .eq("restaurant_id", restaurantId)
    .in("status", ["trialing", "active", "past_due"])
  if (endError) return { ok: false, error: friendlyDbError(endError, "admin.subscription.end") }
  const { error } = await supabase.from("restaurant_subscriptions").insert({
    restaurant_id: restaurantId,
    plan_id: planId,
    status,
    ends_at: endsAt,
    notes,
    created_by: admin.id,
  })
  if (error) return { ok: false, error: friendlyDbError(error, "admin.subscription.insert") }
  refresh()
  return { ok: true, message: "Plan assigned." }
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
  return { ok: true, message: `${parsed.data.email} is now a platform admin. They must set up an authenticator app on first visit.` }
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

export async function requireAdminAal2() {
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
  const { name, slug, categoryId, ownerEmail, ownerName } = parsed.data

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
  })
  if (error || !restaurantId) {
    return {
      ok: false,
      error: friendlyDbError(error, "admin.create_restaurant"),
      fieldErrors: error?.code === "23505" ? { slug: "Already taken." } : undefined,
    }
  }

  const { sent } = await sendEmail(
    inviteEmail({ to: ownerEmail, restaurantName: name, role: "owner", invitedBy: null }),
  )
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
  const { data: restaurant } = await supabase
    .from("restaurants")
    .select("slug")
    .eq("id", parsed.data.restaurantId)
    .maybeSingle()
  invalidatePublicRestaurant(parsed.data.restaurantId, [restaurant?.slug])
  refresh()
  return { ok: true, message: "Status updated." }
}
