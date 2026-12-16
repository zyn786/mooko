import "server-only"
import { isV2Enabled } from "@/config/flags"
import { getCustomerRecency, isAnalyticsEnabled } from "@/lib/engines/analytics"
import { getMarketingAudience, revokeMarketingConsent } from "@/lib/engines/identity"
import { getRewardWaitingCustomers, isLoyaltyEnabled } from "@/lib/engines/loyalty"
import { friendlyDbError } from "@/lib/errors"
import { createClient } from "@/lib/supabase/server"
import {
  BROADCAST_SEGMENTS,
  RECENT_DAYS,
  availableSegments,
  localMonth,
  recipientsFor,
  segmentCounts,
  type AudienceGuest,
  type BroadcastChannel,
  type BroadcastSegment,
  type SegmentCount,
  type SegmentFacts,
} from "./broadcast-core"
import { isQuietHour, quietHoursEnd } from "./core"
import {
  claimDueBroadcasts,
  customersWithPush,
  enqueueBroadcast,
  failBroadcast,
  settleBroadcasts,
  unsubscribeTarget,
} from "./store"

/**
 * Broadcasts (V2, M9; docs/v2/M9-broadcasts-plan.md). Part of the Notification engine, which owns
 * the broadcasts table. Owners compose a message for a segment; the cron tick turns a due
 * broadcast into one queued message per guest and channel (consent, weekly cap, quiet hours),
 * which the normal deferred-send path delivers. Segments come from the Identity, Loyalty and
 * Analytics read APIs; nothing here reads their tables.
 */

type Result<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; error: string; field?: string }

export function isBroadcastsEnabled(): boolean {
  return isV2Enabled("BROADCASTS")
}

async function loadAudience(
  restaurantId: string,
  timeZone: string,
  now: Date,
): Promise<{ guests: AudienceGuest[]; facts: SegmentFacts }> {
  const since = new Date(now.getTime() - RECENT_DAYS * 24 * 60 * 60 * 1000)
  const [contacts, recency, rewards] = await Promise.all([
    getMarketingAudience(restaurantId),
    isAnalyticsEnabled() ? getCustomerRecency(restaurantId, since) : Promise.resolve(null),
    isLoyaltyEnabled() ? getRewardWaitingCustomers(restaurantId) : Promise.resolve(null),
  ])
  const withPush = await customersWithPush(contacts.filter((c) => c.push).map((c) => c.customerId))
  const guests = contacts.map((c) => ({
    customerId: c.customerId,
    push: c.push && withPush.has(c.customerId),
    email: c.email,
    birthMonth: c.birthMonth,
  }))
  return { guests, facts: { recency, rewards, month: localMonth(now, timeZone) } }
}

// --- Owners and managers -----------------------------------------------------------------------

export type BroadcastItem = {
  id: string
  segment: BroadcastSegment
  channels: BroadcastChannel[]
  title: string
  body: string
  status: "scheduled" | "sending" | "sent" | "cancelled" | "failed"
  reason: string | null
  scheduledAt: string
  finishedAt: string | null
  audience: number | null
  sent: number
  failed: number
  skipped: number
  createdBy: string | null
}

export type BroadcastOverview = {
  used: number
  limit: number | null
  canSend: boolean
  items: BroadcastItem[]
}

/** This month's quota and recent broadcasts (owners and managers; the RPC re-checks). Null: no access. */
export async function getBroadcastOverview(restaurantId: string): Promise<BroadcastOverview | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc("broadcast_list", { p_restaurant: restaurantId })
  if (error) {
    if (error.message === "not_authorized") return null
    throw new Error(`Failed to load broadcasts: ${error.message}`)
  }
  const d = data as {
    used: number
    limit: number | null
    can_send: boolean
    items: {
      id: string
      segment: BroadcastSegment
      channels: BroadcastChannel[]
      title: string
      body: string
      status: BroadcastItem["status"]
      reason: string | null
      scheduled_at: string
      finished_at: string | null
      audience: number | null
      sent: number
      failed: number
      skipped: number
      created_by: string | null
    }[]
  }
  return {
    used: d.used,
    limit: d.limit,
    canSend: d.can_send,
    items: d.items.map((i) => ({
      id: i.id,
      segment: i.segment,
      channels: i.channels,
      title: i.title,
      body: i.body,
      status: i.status,
      reason: i.reason,
      scheduledAt: i.scheduled_at,
      finishedAt: i.finished_at,
      audience: i.audience,
      sent: i.sent,
      failed: i.failed,
      skipped: i.skipped,
      createdBy: i.created_by,
    })),
  }
}

export type AudienceSummary = {
  segments: BroadcastSegment[]
  counts: Record<string, SegmentCount>
}

/**
 * How many guests each segment reaches right now, per channel. Counts only, never people. The
 * caller has checked the user may send broadcasts for this restaurant.
 */
export async function getAudienceSummary(restaurantId: string, timeZone: string): Promise<AudienceSummary> {
  const { guests, facts } = await loadAudience(restaurantId, timeZone, new Date())
  const segments = availableSegments(facts)
  return { segments, counts: segmentCounts(segments, guests, facts) }
}

const CREATE_ERRORS: Record<string, string> = {
  not_authorized: "Only owners can send broadcasts.",
  restaurant_not_active: "Your restaurant isn't active, so broadcasts can't be sent.",
  invalid_segment: "Choose who should get it.",
  invalid_channels: "Choose how to send it.",
  invalid_message: "Write a title and a message.",
  invalid_schedule: "Pick a time within the next 14 days.",
}

export async function createBroadcast(input: {
  restaurantId: string
  segment: BroadcastSegment
  channels: BroadcastChannel[]
  title: string
  body: string
  scheduledAt: Date | null
}): Promise<Result<{ id: string }>> {
  if (!BROADCAST_SEGMENTS.includes(input.segment)) return { ok: false, error: CREATE_ERRORS.invalid_segment! }
  const supabase = await createClient()
  const { data, error } = await supabase.rpc("broadcast_create", {
    p_restaurant: input.restaurantId,
    p_segment: input.segment,
    p_channels: input.channels,
    p_title: input.title,
    p_body: input.body,
    // null = send now; the generated types don't mark the argument nullable.
    p_scheduled_at: (input.scheduledAt?.toISOString() ?? null) as string,
  })
  if (error) {
    if (error.message === "plan_limit_reached") {
      return { ok: false, error: "You've used this month's broadcasts on your plan. Upgrade for more." }
    }
    const known = CREATE_ERRORS[error.message]
    return { ok: false, error: known ?? friendlyDbError(error, "broadcasts.create") }
  }
  return { ok: true, data: { id: (data as { id: string }).id } }
}

export async function cancelBroadcast(broadcastId: string): Promise<Result> {
  const supabase = await createClient()
  const { error } = await supabase.rpc("broadcast_cancel", { p_id: broadcastId })
  if (error) {
    if (error.message === "not_found") return { ok: false, error: "Broadcast not found." }
    if (error.message === "not_cancellable") return { ok: false, error: "It has already gone out." }
    return { ok: false, error: friendlyDbError(error, "broadcasts.cancel") }
  }
  return { ok: true }
}

// --- Cron tick ---------------------------------------------------------------------------------

export type BroadcastRun = { started: number; queued: number; capped: number; failed: number }

/** Due broadcasts → one queued message per guest and channel, held until 08:00 at night. */
export async function startDueBroadcasts(now = new Date()): Promise<BroadcastRun> {
  const run: BroadcastRun = { started: 0, queued: 0, capped: 0, failed: 0 }
  if (!isBroadcastsEnabled()) return run
  for (const b of await claimDueBroadcasts(5)) {
    if (!b.restaurantActive) {
      await failBroadcast(b.id, "restaurant_not_active")
      run.failed++
      continue
    }
    const segment = BROADCAST_SEGMENTS.find((s) => s === b.segment)
    const { guests, facts } = await loadAudience(b.restaurantId, b.timeZone, now)
    if (!segment || !availableSegments(facts).includes(segment)) {
      await failBroadcast(b.id, "segment_unavailable")
      run.failed++
      continue
    }
    const recipients = recipientsFor(segment, b.channels, guests, facts)
    const notBefore = isQuietHour(now, b.timeZone) ? quietHoursEnd(now, b.timeZone) : null
    const out = await enqueueBroadcast(b.id, recipients, notBefore)
    if (!out) continue
    run.started++
    run.queued += recipients.length
    run.capped += out.capped
  }
  return run
}

export { settleBroadcasts }

// --- Guests: one-tap unsubscribe ---------------------------------------------------------------

export type Unsubscribe = { restaurantName: string; restaurantSlug: string; channel: "push" | "email" }

/** Who a broadcast message's unsubscribe link is for. Null: unknown link or broadcasts off. */
export async function getUnsubscribeTarget(messageId: string): Promise<Unsubscribe | null> {
  if (!isBroadcastsEnabled()) return null
  const t = await unsubscribeTarget(messageId)
  return t ? { restaurantName: t.restaurantName, restaurantSlug: t.restaurantSlug, channel: t.channel } : null
}

/** Stops offers from that restaurant on that channel. Repeating it is harmless. */
export async function unsubscribeFromBroadcast(messageId: string): Promise<Unsubscribe | null> {
  if (!isBroadcastsEnabled()) return null
  const t = await unsubscribeTarget(messageId)
  if (!t) return null
  await revokeMarketingConsent(t.customerId, t.restaurantId, t.channel === "push" ? "push" : "email_marketing")
  return { restaurantName: t.restaurantName, restaurantSlug: t.restaurantSlug, channel: t.channel }
}
