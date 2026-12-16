import "server-only"
import { isV2Enabled } from "@/config/flags"
import { optionalServerEnv } from "@/config/server-env"
import type { DeliveredEvent, EventHandler } from "@/lib/engines/events"
import { customerHasConsent, getBranchDeviceIds, getBroadcastContact, getOwnerContacts, getPinLockDetails } from "@/lib/engines/identity"
import { getCardProgress, getRewardSummary, isLoyaltyEnabled } from "@/lib/engines/loyalty"
import { getOrderSummary } from "@/lib/engines/order"
import { friendlyDbError } from "@/lib/errors"
import { formatMoney } from "@/lib/money"
import { sendMail, staffLockedEmail, weeklyDigestEmail, welcomeEmail, type DigestNumbers } from "@/lib/mailer"
import { createClient } from "@/lib/supabase/server"
import { RetryLater, notifyCustomer, notifyDevices, notifyUsers, sendDue, type Deps, type DueResult } from "./pipeline"
import { createWebPushProvider, type PushProvider } from "./push"
import { isBroadcastsEnabled, settleBroadcasts, startDueBroadcasts, type BroadcastRun } from "./broadcasts"
import {
  dbStore,
  forgetCustomer,
  hasActivePush,
  hasDevicePush,
  moveSubscriptions,
  subscribeDevicePush,
  subscribePush,
  unsubscribeDevicePush,
  unsubscribePush,
} from "./store"

/**
 * Notification engine (V2, M6; docs/v2/M6-notifications.md). Owns notification_templates,
 * notification_rules, push_subscriptions and notifications. Reacts to events, decides who gets
 * which message, checks consent, caps and quiet hours, sends through a provider (web push,
 * email) and records the result. Off while V2_NOTIFICATIONS is off: handlers return at once,
 * pages and actions refuse.
 */

export function isNotificationsEnabled(): boolean {
  return isV2Enabled("NOTIFICATIONS")
}

/** The VAPID public key browsers subscribe with, or null when push isn't set up. */
export function getPushPublicKey(): string | null {
  if (!isNotificationsEnabled()) return null
  const pub = optionalServerEnv("VAPID_PUBLIC_KEY")
  return pub && optionalServerEnv("VAPID_PRIVATE_KEY") && optionalServerEnv("VAPID_SUBJECT") ? pub : null
}

function pushProvider(): PushProvider | null {
  const publicKey = optionalServerEnv("VAPID_PUBLIC_KEY")
  const privateKey = optionalServerEnv("VAPID_PRIVATE_KEY")
  const subject = optionalServerEnv("VAPID_SUBJECT")
  return publicKey && privateKey && subject ? createWebPushProvider({ publicKey, privateKey, subject }) : null
}

function deps(): Deps {
  return {
    store: dbStore,
    push: pushProvider(),
    sendMail: (email) => sendMail(email),
    hasPushConsent: (customerId, restaurantId) => customerHasConsent(customerId, "push", restaurantId),
    broadcastContact: (customerId, restaurantId, channel) => getBroadcastContact(customerId, restaurantId, channel),
    now: () => new Date(),
  }
}

const idOf = (v: unknown): string => {
  if (typeof v !== "string" || !/^[0-9a-f-]{36}$/i.test(v)) throw new Error("event payload is missing an id")
  return v
}

// ---------------------------------------------------------------------------------------------
// Event handlers
// ---------------------------------------------------------------------------------------------

async function onStampEarned(e: DeliveredEvent) {
  const card = await getCardProgress(idOf(e.payload.card_id))
  if (!card?.required) return
  const stamps = Number(e.payload.stamps)
  if (!Number.isInteger(stamps)) return
  const left = card.required - stamps
  await notifyCustomer(deps(), e, {
    restaurantId: card.restaurantId,
    timeZone: card.timeZone,
    customerId: card.customerId,
    facts: { stampsLeft: left },
    vars: { restaurant: card.restaurantName, stamps, required: card.required, left, reward: card.rewardLabel },
    url: `/me/card/${card.slug}`,
  })
}

async function onRewardIssued(e: DeliveredEvent) {
  const reward = await getRewardSummary(idOf(e.payload.reward_id))
  if (!reward || reward.status !== "available") return
  await notifyCustomer(deps(), e, {
    restaurantId: reward.restaurantId,
    timeZone: reward.timeZone,
    customerId: reward.customerId,
    facts: { kind: reward.kind },
    vars: { restaurant: reward.restaurantName, reward: reward.label },
    url: `/me/card/${reward.slug}`,
  })
}

async function onPinLocked(e: DeliveredEvent) {
  if (!e.restaurantId) return
  const [contacts, details] = await Promise.all([
    getOwnerContacts(e.restaurantId),
    getPinLockDetails(idOf(e.payload.membership_id), typeof e.payload.device_id === "string" ? e.payload.device_id : null),
  ])
  if (!contacts || !details) return
  const lockedUntil = new Date(String(e.payload.locked_until))
  if (Number.isNaN(lockedUntil.getTime())) return
  await notifyUsers(
    deps(),
    e,
    e.restaurantId,
    "owners",
    contacts.owners.map((o) => ({ userId: o.userId, email: o.email })),
    (key) =>
      key === "pin_locked"
        ? staffLockedEmail({
            restaurantName: contacts.restaurantName,
            staffName: details.staffName,
            branchName: details.branchName,
            deviceLabel: details.deviceLabel,
            lockedUntil,
            attempts: 5,
            timeZone: contacts.timeZone,
          })
        : null,
  )
}

async function onOwnerSignedUp(e: DeliveredEvent) {
  if (!e.restaurantId || e.actor.type !== "user" || !e.actor.id) return
  const contacts = await getOwnerContacts(e.restaurantId)
  const owner = contacts?.owners.find((o) => o.userId === e.actor.id)
  if (!contacts || !owner) return
  await notifyUsers(deps(), e, e.restaurantId, "actor", [{ userId: owner.userId, email: owner.email }], (key) =>
    key === "welcome" ? welcomeEmail({ ownerName: owner.name, restaurantName: contacts.restaurantName }) : null,
  )
}

// Orders (M8): new orders alert the branch's counter devices; status changes and a staff
// cancellation tell the guest. Text comes from the order engine's read API, never the payload.
async function onOrderPlaced(e: DeliveredEvent) {
  const order = await getOrderSummary(idOf(e.payload.order_id))
  if (!order) return
  await notifyDevices(deps(), e, {
    restaurantId: order.restaurantId,
    branchId: order.branchId,
    deviceIds: await getBranchDeviceIds(order.branchId),
    vars: { ticket: order.ticket, table: order.table, items: order.itemCount, total: formatMoney(order.totalMinor, order.currency) },
    url: "/staff",
  })
}

async function notifyOrderGuest(e: DeliveredEvent, kind: string) {
  const order = await getOrderSummary(idOf(e.payload.order_id))
  if (!order) return
  await notifyCustomer(deps(), e, {
    restaurantId: order.restaurantId,
    timeZone: order.timeZone,
    customerId: idOf(e.payload.customer_id),
    facts: { kind },
    vars: { restaurant: order.restaurantName, ticket: order.ticket, table: order.table },
    url: `/orders/${order.orderId}`,
  })
}

/** Counts from analytics.weekly_digest_ready (numbers only). */
export function digestNumbers(raw: unknown, withLoyalty: boolean): DigestNumbers | null {
  if (!raw || typeof raw !== "object") return null
  const r = raw as Record<string, unknown>
  const n = (k: string) => (typeof r[k] === "number" && Number.isFinite(r[k]) ? (r[k] as number) : 0)
  return {
    visits: n("visits"),
    newCustomers: n("new_customers"),
    returningCustomers: n("returning_customers"),
    ...(withLoyalty ? { stampsEarned: n("stamps_earned"), rewardsRedeemed: n("rewards_redeemed") } : {}),
  }
}

async function onWeeklyDigest(e: DeliveredEvent) {
  const weekStart = String(e.payload.week_start ?? "")
  if (!e.restaurantId || !/^\d{4}-\d{2}-\d{2}$/.test(weekStart)) return
  const withLoyalty = isLoyaltyEnabled()
  const week = digestNumbers(e.payload.week, withLoyalty)
  if (!week) return
  const contacts = await getOwnerContacts(e.restaurantId)
  if (!contacts) return
  await notifyUsers(
    deps(),
    e,
    e.restaurantId,
    "owners",
    contacts.owners.map((o) => ({ userId: o.userId, email: o.email })),
    (key) =>
      key === "weekly_digest"
        ? weeklyDigestEmail({
            restaurantName: contacts.restaurantName,
            weekStart: new Date(`${weekStart}T00:00:00Z`),
            timeZone: "UTC",
            week,
            previousWeek: digestNumbers(e.payload.previous_week, withLoyalty) ?? undefined,
          })
        : null,
  )
}

export function registerNotificationHandlers(subscribe: (type: string, handler: string, fn: EventHandler) => void): void {
  const guarded =
    (fn: EventHandler): EventHandler =>
    async (event) => {
      if (!isNotificationsEnabled()) return
      try {
        await fn(event)
      } catch (error) {
        // Unreachable provider: fail the delivery so the event engine retries it with backoff.
        if (error instanceof RetryLater) throw new Error(`notification: ${error.message}`)
        throw error
      }
    }

  subscribe("stamp.earned", "notification.onStampEarned", guarded(onStampEarned))
  subscribe("reward.issued", "notification.onRewardIssued", guarded(onRewardIssued))
  subscribe("staff.pin_locked", "notification.onPinLocked", guarded(onPinLocked))
  subscribe("owner.signed_up", "notification.onOwnerSignedUp", guarded(onOwnerSignedUp))
  subscribe("analytics.weekly_digest_ready", "notification.onWeeklyDigest", guarded(onWeeklyDigest))
  subscribe("order.placed", "notification.onOrderPlaced", guarded(onOrderPlaced))
  subscribe(
    "order.status_changed",
    "notification.onOrderStatusChanged",
    guarded((e) => notifyOrderGuest(e, String(e.payload.to ?? ""))),
  )
  subscribe(
    "order.cancelled",
    "notification.onOrderCancelled",
    guarded((e) => notifyOrderGuest(e, String(e.payload.by ?? ""))),
  )
  subscribe(
    "customer.merged",
    "notification.onCustomerMerged",
    guarded((e) => moveSubscriptions(idOf(e.payload.from_customer_id), idOf(e.payload.into_customer_id))),
  )
  subscribe(
    "consent.changed",
    "notification.onConsentChanged",
    guarded(async (e) => {
      // The guest deleted their profile (profile_data revoked): forget their browsers.
      if (e.payload.type === "profile_data" && e.payload.granted === false) await forgetCustomer(idOf(e.payload.customer_id))
    }),
  )
}

/** Time the tick may spend sending queued messages (the route allows 60 s). */
const SEND_BUDGET_MS = 40_000
const SEND_BATCH = 50

export type TickNotifications = DueResult & { broadcasts: BroadcastRun | null; broadcastsFinished: number }

/**
 * Called by the cron tick: turns due broadcasts into queued messages, then sends queued messages
 * whose time has come (quiet hours over, broadcasts) in batches until the time budget is used,
 * then updates broadcast counts.
 */
export async function sendDueNotifications(): Promise<TickNotifications | null> {
  if (!isNotificationsEnabled()) return null
  const started = Date.now()
  const broadcasts = isBroadcastsEnabled() ? await startDueBroadcasts() : null
  const total: DueResult = { sent: 0, suppressed: 0, failed: 0, retrying: 0 }
  const d = deps()
  for (;;) {
    const r = await sendDue(d, SEND_BATCH)
    total.sent += r.sent
    total.suppressed += r.suppressed
    total.failed += r.failed
    total.retrying += r.retrying
    const handled = r.sent + r.suppressed + r.failed + r.retrying
    if (handled < SEND_BATCH || Date.now() - started > SEND_BUDGET_MS) break
  }
  const broadcastsFinished = isBroadcastsEnabled() ? await settleBroadcasts() : 0
  return { ...total, broadcasts, broadcastsFinished }
}

// ---------------------------------------------------------------------------------------------
// Guest devices (the app resolves the customer from the browser cookie first)
// ---------------------------------------------------------------------------------------------

export type PushSubscriptionInput = {
  endpoint: string
  p256dh: string
  auth: string
  platform: "android" | "ios" | "desktop" | "other"
}

export async function addPushDevice(customerId: string, input: PushSubscriptionInput): Promise<void> {
  await subscribePush({ customerId, ...input })
}

export async function removePushDevice(customerId: string, endpoint: string): Promise<void> {
  await unsubscribePush(customerId, endpoint)
}

export async function customerHasPushDevice(customerId: string): Promise<boolean> {
  return hasActivePush(customerId)
}

// Counter devices (order alerts). The app checks the device cookie and the staff session first.
export async function addCounterPushDevice(deviceId: string, input: PushSubscriptionInput): Promise<void> {
  await subscribeDevicePush({ deviceId, ...input })
}

export async function removeCounterPushDevice(deviceId: string): Promise<void> {
  await unsubscribeDevicePush(deviceId)
}

export async function counterHasPushDevice(deviceId: string): Promise<boolean> {
  return hasDevicePush(deviceId)
}

// ---------------------------------------------------------------------------------------------
// Owner settings: guest messages on or off, with the text for a preview
// ---------------------------------------------------------------------------------------------

export type GuestRule = {
  ruleKey: string
  eventType: string
  class: "transactional" | "engagement"
  enabled: boolean
  title: string
  body: string
}

export async function getGuestRules(restaurantId: string): Promise<GuestRule[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc("notification_guest_rules", { p_restaurant: restaurantId })
  if (error) throw new Error(`Failed to load guest notifications: ${error.message}`)
  return ((data ?? []) as { rule_key: string; event_type: string; class: GuestRule["class"]; enabled: boolean; title: string; body: string }[]).map(
    (r) => ({ ruleKey: r.rule_key, eventType: r.event_type, class: r.class, enabled: r.enabled, title: r.title, body: r.body }),
  )
}

export async function setGuestRule(
  restaurantId: string,
  ruleKey: string,
  enabled: boolean,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = await createClient()
  const { error } = await supabase.rpc("notification_set_rule", { p_restaurant: restaurantId, p_rule_key: ruleKey, p_enabled: enabled })
  if (error) {
    if (error.message === "invalid_rule") return { ok: false, error: "That message doesn't exist." }
    return { ok: false, error: friendlyDbError(error, "notifications.setRule") }
  }
  return { ok: true }
}

// ---------------------------------------------------------------------------------------------
// Per-person preferences (owners): the weekly summary email
// ---------------------------------------------------------------------------------------------

export async function getMyNotificationPrefs(restaurantId: string): Promise<{ weeklyDigest: boolean } | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc("notification_my_prefs", { p_restaurant: restaurantId })
  if (error) {
    if (error.message === "not_authorized") return null
    throw new Error(`Failed to load notification preferences: ${error.message}`)
  }
  return { weeklyDigest: (data as { weekly_digest?: boolean } | null)?.weekly_digest !== false }
}

export async function setMyNotificationPref(
  restaurantId: string,
  ruleKey: "weekly_digest",
  enabled: boolean,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = await createClient()
  const { error } = await supabase.rpc("notification_set_my_pref", { p_restaurant: restaurantId, p_rule_key: ruleKey, p_enabled: enabled })
  if (error) {
    if (error.message === "not_authorized") return { ok: false, error: "Only owners get the weekly summary." }
    return { ok: false, error: friendlyDbError(error, "notifications.setPref") }
  }
  return { ok: true }
}

export { renderTemplate } from "./core"

// ---------------------------------------------------------------------------------------------
// Broadcasts (M9)
// ---------------------------------------------------------------------------------------------

export {
  cancelBroadcast,
  createBroadcast,
  getAudienceSummary,
  getBroadcastOverview,
  getUnsubscribeTarget,
  isBroadcastsEnabled,
  unsubscribeFromBroadcast,
  type AudienceSummary,
  type BroadcastItem,
  type BroadcastOverview,
  type Unsubscribe,
} from "./broadcasts"