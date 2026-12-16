"use server"

import { refresh } from "next/cache"
import { getSessionUser } from "@/features/auth/session"
import { getMyRestaurants } from "@/features/restaurants/queries"
import { type ActionResult, zodFieldErrors } from "@/lib/action-result"
import { getCurrentCustomer, setRestaurantConsent } from "@/lib/engines/identity"
import { scheduleProblem, zonedTimeToUtc } from "@/lib/engines/notification/broadcast-core"
import { isQuietHour } from "@/lib/engines/notification/core"
import { cancelBroadcast, createBroadcast, isBroadcastsEnabled, unsubscribeFromBroadcast } from "@/lib/engines/notification"
import { rateLimit } from "@/lib/security/rate-limit"
import { getClientIp, hashIdentifier } from "@/lib/security/request"
import { broadcastIdSchema, createBroadcastSchema, emailOffersSchema, unsubscribeSchema } from "./schemas"

/*
 * Broadcasts (V2, M9). Only owners send or cancel (owner decision 2026-12-17); the RPCs check the
 * role, the plan's monthly quota and the send time again.
 */

const OFF = { ok: false as const, error: "Broadcasts aren't available." }
const NOT_OWNER = { ok: false as const, error: "Only owners can send broadcasts." }

async function ownerOf(restaurantId: string) {
  const user = await getSessionUser()
  if (!user) return null
  const m = (await getMyRestaurants(user.id)).find((x) => x.restaurant.id === restaurantId)
  return m?.role === "owner" ? { user, restaurant: m.restaurant } : null
}

export async function createBroadcastAction(input: unknown): Promise<ActionResult> {
  if (!isBroadcastsEnabled()) return OFF
  const parsed = createBroadcastSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  }
  const d = parsed.data
  const owner = await ownerOf(d.restaurantId)
  if (!owner) return NOT_OWNER
  if (!(await rateLimit(`broadcast:create:${owner.user.id}`, 10, 60 * 60))) {
    return { ok: false, error: "Too many broadcasts at once. Please try again later." }
  }

  let scheduledAt: Date | null = null
  if (d.when === "later") {
    scheduledAt = zonedTimeToUtc(d.sendAt ?? "", owner.restaurant.timezone || "Asia/Karachi")
    const problem = scheduledAt ? scheduleProblem(scheduledAt, new Date()) : "Pick a date and time."
    if (problem) return { ok: false, error: problem, fieldErrors: { sendAt: problem } }
  }

  const result = await createBroadcast({
    restaurantId: d.restaurantId,
    segment: d.segment,
    channels: d.channels,
    title: d.title,
    body: d.body,
    scheduledAt,
  })
  if (!result.ok) return { ok: false, error: result.error }
  refresh()
  if (scheduledAt) return { ok: true, message: "Broadcast scheduled." }
  const night = isQuietHour(new Date(), owner.restaurant.timezone || "Asia/Karachi")
  return {
    ok: true,
    message: night
      ? "Broadcast saved. It goes out at 08:00, after quiet hours."
      : "Broadcast is on its way. It goes out within a minute or two.",
  }
}

export async function cancelBroadcastAction(input: unknown): Promise<ActionResult> {
  if (!isBroadcastsEnabled()) return OFF
  const parsed = broadcastIdSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Something went wrong. Please try again." }
  if (!(await getSessionUser())) return { ok: false, error: "Your session ended. Sign in again." }
  const result = await cancelBroadcast(parsed.data.id)
  if (!result.ok) return result
  refresh()
  return { ok: true, message: "Broadcast cancelled." }
}

/** Guests: offers by email from one restaurant (unticked until the guest turns it on). */
export async function setEmailOffersAction(input: unknown): Promise<ActionResult> {
  if (!isBroadcastsEnabled()) return OFF
  const parsed = emailOffersSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Something went wrong. Please try again." }
  if (!(await getCurrentCustomer())) return { ok: false, error: "We couldn't find your profile. Create it again to continue." }
  const result = await setRestaurantConsent(parsed.data.restaurantId, "email_marketing", parsed.data.granted)
  if (!result.ok) return { ok: false, error: result.error }
  refresh()
  return { ok: true, message: parsed.data.granted ? "Offers by email are on." : "Offers by email are off." }
}

/** Guests: the one-tap unsubscribe page (no sign-in; the link's message id is the token). */
export async function unsubscribeAction(input: unknown): Promise<ActionResult> {
  if (!isBroadcastsEnabled()) return OFF
  const parsed = unsubscribeSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "This unsubscribe link isn't valid." }
  if (!(await rateLimit(`unsubscribe:${hashIdentifier(await getClientIp())}`, 60, 60 * 60))) {
    return { ok: false, error: "Too many tries. Please try again later." }
  }
  const done = await unsubscribeFromBroadcast(parsed.data.token)
  if (!done) return { ok: false, error: "This unsubscribe link isn't valid." }
  return { ok: true }
}