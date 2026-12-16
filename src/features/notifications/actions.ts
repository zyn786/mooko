"use server"

import { refresh } from "next/cache"
import { requireUser } from "@/features/auth/session"
import { getMyRestaurants } from "@/features/restaurants/queries"
import type { ActionResult } from "@/lib/action-result"
import { getCurrentCustomer, setRestaurantConsent } from "@/lib/engines/identity"
import { isAnalyticsEnabled } from "@/lib/engines/analytics"
import {
  addPushDevice,
  getPushPublicKey,
  isNotificationsEnabled,
  removePushDevice,
  setGuestRule,
  setMyNotificationPref,
} from "@/lib/engines/notification"
import { rateLimit } from "@/lib/security/rate-limit"
import { guestRuleSchema, offersConsentSchema, pushSubscribeSchema, pushUnsubscribeSchema, weeklyDigestSchema } from "./schemas"

/*
 * Notification actions (V2, M6). Guests act through their customer cookie; owners and managers
 * by role (the RPC checks the role again).
 */

const OFF: ActionResult = { ok: false, error: "Notifications aren't available." }
const NO_PROFILE: ActionResult = { ok: false, error: "We couldn't find your profile. Open your card again to continue." }
const INVALID: ActionResult = { ok: false, error: "Something went wrong. Please try again." }

// --- Guests --------------------------------------------------------------------------------------

/** Saves this browser's push subscription; `offers` also grants this restaurant's push consent. */
export async function enablePushAction(input: unknown): Promise<ActionResult> {
  if (!getPushPublicKey()) return OFF
  const parsed = pushSubscribeSchema.safeParse(input)
  if (!parsed.success) return INVALID
  const customer = await getCurrentCustomer()
  if (!customer) return NO_PROFILE
  if (!(await rateLimit(`push:subscribe:${customer.id}`, 20, 60 * 60))) {
    return { ok: false, error: "Too many tries. Please wait a little and try again." }
  }
  const { restaurantId, endpoint, keys, platform, offers } = parsed.data
  try {
    await addPushDevice(customer.id, { endpoint, p256dh: keys.p256dh, auth: keys.auth, platform })
  } catch {
    return { ok: false, error: "We couldn't turn on notifications. Please try again." }
  }
  if (offers) {
    const consent = await setRestaurantConsent(restaurantId, "push", true)
    if (!consent.ok) return { ok: false, error: consent.error }
  }
  refresh()
  return { ok: true, message: "Notifications are on." }
}

export async function disablePushAction(input: unknown): Promise<ActionResult> {
  if (!isNotificationsEnabled()) return OFF
  const parsed = pushUnsubscribeSchema.safeParse(input)
  if (!parsed.success) return INVALID
  const customer = await getCurrentCustomer()
  if (!customer) return NO_PROFILE
  try {
    await removePushDevice(customer.id, parsed.data.endpoint)
  } catch {
    return { ok: false, error: "We couldn't turn off notifications. Please try again." }
  }
  refresh()
  return { ok: true, message: "Notifications are off on this device." }
}

/** Offers and reminders from one restaurant (engagement messages). */
export async function setOffersConsentAction(input: unknown): Promise<ActionResult> {
  if (!isNotificationsEnabled()) return OFF
  const parsed = offersConsentSchema.safeParse(input)
  if (!parsed.success) return INVALID
  if (!(await getCurrentCustomer())) return NO_PROFILE
  const result = await setRestaurantConsent(parsed.data.restaurantId, "push", parsed.data.granted)
  if (!result.ok) return { ok: false, error: result.error }
  refresh()
  return { ok: true, message: parsed.data.granted ? "Offers and reminders are on." : "Offers and reminders are off." }
}

// --- Owners and managers -------------------------------------------------------------------------

export async function setGuestRuleAction(input: unknown): Promise<ActionResult> {
  if (!isNotificationsEnabled()) return OFF
  const parsed = guestRuleSchema.safeParse(input)
  if (!parsed.success) return INVALID
  const user = await requireUser()
  const m = (await getMyRestaurants(user.id)).find((x) => x.restaurant.id === parsed.data.restaurantId)
  if (!m || (m.role !== "owner" && m.role !== "manager")) return { ok: false, error: "You don't have permission to do that." }
  const result = await setGuestRule(parsed.data.restaurantId, parsed.data.ruleKey, parsed.data.enabled)
  if (!result.ok) return result
  refresh()
  return { ok: true, message: "Saved." }
}

/** The caller's own weekly summary email (owners; the RPC re-checks the role). */
export async function setWeeklyDigestAction(input: unknown): Promise<ActionResult> {
  if (!isAnalyticsEnabled() || !isNotificationsEnabled()) return OFF
  const parsed = weeklyDigestSchema.safeParse(input)
  if (!parsed.success) return INVALID
  const user = await requireUser()
  const m = (await getMyRestaurants(user.id)).find((x) => x.restaurant.id === parsed.data.restaurantId)
  if (m?.role !== "owner") return { ok: false, error: "Only owners get the weekly summary." }
  const result = await setMyNotificationPref(parsed.data.restaurantId, "weekly_digest", parsed.data.enabled)
  if (!result.ok) return result
  refresh()
  return { ok: true, message: parsed.data.enabled ? "Weekly summary on." : "Weekly summary off." }
}