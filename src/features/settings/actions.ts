"use server"

import { refresh } from "next/cache"
import { redirect } from "next/navigation"
import { requireUser } from "@/features/auth/session"
import { invalidatePublicRestaurant } from "@/features/public-page/invalidate"
import { getMyRestaurants } from "@/features/restaurants/queries"
import { type ActionResult, zodFieldErrors } from "@/lib/action-result"
import { friendlyDbError } from "@/lib/errors"
import { createClient } from "@/lib/supabase/server"
import { accountSchema, feedbackAlertsSchema, restaurantSettingsSchema } from "./schemas"

function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz })
    return true
  } catch {
    return false
  }
}

export async function saveRestaurantSettings(input: unknown): Promise<ActionResult> {
  const parsed = restaurantSettingsSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Check the settings and try again." }
  const { restaurantId, timezone } = parsed.data
  if (!isValidTimeZone(timezone)) return { ok: false, error: "Choose a valid time zone.", fieldErrors: { timezone: "Invalid." } }

  const membership = await requireOwnerOrManager(restaurantId)
  if (!membership) return { ok: false, error: "You don't have permission to change these settings." }

  const supabase = await createClient()
  const r = await supabase.from("restaurants").update({ timezone }).eq("id", restaurantId).select("id").maybeSingle()
  if (r.error) return { ok: false, error: friendlyDbError(r.error, "settings.timezone") }
  if (!r.data) return { ok: false, error: "These settings can't be changed right now." }

  invalidatePublicRestaurant(restaurantId, [membership.restaurant.slug])
  refresh()
  return { ok: true, message: "Time zone saved." }
}

/** Feedback email alerts, saved as soon as a switch changes (Feedback page). Owners and managers. */
export async function saveFeedbackAlerts(input: unknown): Promise<ActionResult> {
  const parsed = feedbackAlertsSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Check the settings and try again." }
  const { restaurantId, feedbackEmail, feedbackLowOnly } = parsed.data
  if (!(await requireOwnerOrManager(restaurantId))) {
    return { ok: false, error: "You don't have permission to change these settings." }
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from("restaurant_settings")
    .update({ notification_prefs: { feedbackEmail, feedbackLowOnly } })
    .eq("restaurant_id", restaurantId)
    .select("restaurant_id")
    .maybeSingle()
  if (error) return { ok: false, error: friendlyDbError(error, "settings.notifications") }
  if (!data) return { ok: false, error: "These settings can't be changed right now." }
  refresh()
  return {
    ok: true,
    message: !feedbackEmail
      ? "Feedback emails off."
      : feedbackLowOnly
        ? "You'll get an email for 1–3 star feedback."
        : "You'll get an email for all new feedback.",
  }
}

async function requireOwnerOrManager(restaurantId: string) {
  const user = await requireUser()
  const membership = (await getMyRestaurants(user.id)).find((m) => m.restaurant.id === restaurantId)
  return membership && ["owner", "manager"].includes(membership.role) ? membership : null
}

export async function saveAccount(input: unknown): Promise<ActionResult> {
  const parsed = accountSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  }
  const user = await requireUser()
  const supabase = await createClient()
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName, phone: parsed.data.phone })
    .eq("id", user.id)
  if (error) return { ok: false, error: friendlyDbError(error, "account.save") }
  refresh()
  return { ok: true, message: "Account saved." }
}

/** Revokes every session for this account (all devices), then returns to login. */
export async function signOutEverywhere() {
  await requireUser()
  const supabase = await createClient()
  await supabase.auth.signOut({ scope: "global" })
  redirect("/login")
}
