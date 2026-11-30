"use server"

import { refresh } from "next/cache"
import { redirect } from "next/navigation"
import { requireUser } from "@/features/auth/session"
import { invalidatePublicRestaurant } from "@/features/public-page/invalidate"
import { getMyRestaurants } from "@/features/restaurants/queries"
import { type ActionResult, zodFieldErrors } from "@/lib/action-result"
import { friendlyDbError } from "@/lib/errors"
import { createClient } from "@/lib/supabase/server"
import { accountSchema, restaurantSettingsSchema } from "./schemas"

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
  const { restaurantId, timezone, notifications } = parsed.data
  if (!isValidTimeZone(timezone)) return { ok: false, error: "Choose a valid time zone.", fieldErrors: { timezone: "Invalid." } }

  const user = await requireUser()
  const membership = (await getMyRestaurants(user.id)).find((m) => m.restaurant.id === restaurantId)
  if (!membership || !["owner", "manager"].includes(membership.role)) {
    return { ok: false, error: "You don't have permission to change these settings." }
  }

  const supabase = await createClient()
  const [r, s] = await Promise.all([
    supabase.from("restaurants").update({ timezone }).eq("id", restaurantId).select("id").maybeSingle(),
    supabase
      .from("restaurant_settings")
      .update({ notification_prefs: notifications })
      .eq("restaurant_id", restaurantId)
      .select("restaurant_id")
      .maybeSingle(),
  ])
  if (r.error) return { ok: false, error: friendlyDbError(r.error, "settings.timezone") }
  if (s.error) return { ok: false, error: friendlyDbError(s.error, "settings.notifications") }
  if (!r.data || !s.data) return { ok: false, error: "These settings can't be changed right now." }

  invalidatePublicRestaurant(restaurantId, [membership.restaurant.slug])
  refresh()
  return { ok: true, message: "Settings saved." }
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
