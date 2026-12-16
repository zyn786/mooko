import "server-only"
import { createAdminClient } from "@/lib/supabase/admin"
import type { Rule } from "./core"
import type { QueuedNotification, RecordResult, Store } from "./pipeline"

/** The engine's own tables, through service-role RPCs (no table grants exist). */

function admin() {
  const client = createAdminClient()
  if (!client) throw new Error("Notification engine needs SUPABASE_SERVICE_ROLE_KEY")
  return client
}

function check(name: string, error: { message: string } | null) {
  if (error) throw new Error(`${name} failed: ${error.message}`)
}

type RecordRow = {
  result: "recorded" | "duplicate" | "capped"
  id?: string
  status?: "queued" | "sent" | "failed" | "suppressed"
  not_before?: string | null
  payload?: Record<string, string>
}

export const dbStore: Store = {
  async rulesFor(restaurantId, eventType) {
    const { data, error } = await admin().rpc("notification_rules_for", {
      // Nullable arguments; the generated types don't mark them so.
      p_restaurant: restaurantId as string,
      p_event_type: eventType,
    })
    check("notification_rules_for", error)
    return (data ?? []).map(
      (r): Rule => ({
        ruleKey: r.rule_key,
        templateKey: r.template_key,
        channel: r.channel as Rule["channel"],
        recipient: r.recipient as Rule["recipient"],
        class: r.class as Rule["class"],
        conditions: (r.conditions ?? {}) as Record<string, unknown>,
        enabled: r.enabled,
      }),
    )
  },

  async pushTemplates(keys) {
    const { data, error } = await admin().rpc("notification_templates_for", { p_keys: keys })
    check("notification_templates_for", error)
    return new Map((data ?? []).map((t) => [t.key, { title: t.title, body: t.body }]))
  },

  async record(input) {
    const { data, error } = await admin().rpc("notification_record", {
      p_event: input.eventId,
      p_rule: input.ruleKey,
      p_template: input.templateKey,
      p_restaurant: input.restaurantId as string,
      p_recipient_kind: input.recipientKind,
      p_recipient: input.recipientId,
      p_channel: input.channel,
      p_class: input.class,
      p_week_cap: input.weekCap as number,
      p_payload: input.payload,
      p_not_before: (input.notBefore?.toISOString() ?? null) as string,
    })
    check("notification_record", error)
    const row = data as RecordRow
    if (row.result === "capped") return { result: "capped" }
    return {
      result: row.result,
      id: row.id as string,
      status: row.status ?? "queued",
      notBefore: row.not_before ?? null,
      payload: row.payload ?? {},
    } satisfies RecordResult
  },

  async finish(id, status, reason, providerId) {
    const { error } = await admin().rpc("notification_finish", {
      p_id: id,
      p_status: status,
      p_reason: reason ?? "",
      p_provider_id: providerId ?? "",
    })
    check("notification_finish", error)
  },

  async pushTargets(customerId) {
    const { data, error } = await admin().rpc("push_subscriptions_for", { p_customer: customerId })
    check("push_subscriptions_for", error)
    return data ?? []
  },

  async deviceTargets(deviceIds) {
    const { data, error } = await admin().rpc("push_device_targets", { p_devices: deviceIds })
    check("push_device_targets", error)
    return data ?? []
  },

  async markPush(subscriptionId, ok) {
    const { error } = await admin().rpc("push_mark", { p_id: subscriptionId, p_ok: ok })
    check("push_mark", error)
  },

  async optedOut(restaurantId, ruleKey) {
    const { data, error } = await admin().rpc("notification_opted_out", { p_restaurant: restaurantId, p_rule_key: ruleKey })
    check("notification_opted_out", error)
    return new Set((data ?? []) as string[])
  },

  async claimDue(limit) {
    const { data, error } = await admin().rpc("notification_claim_due", { p_limit: limit })
    check("notification_claim_due", error)
    return (data ?? []).map(
      (n): QueuedNotification => ({
        id: n.id,
        restaurantId: n.restaurant_id,
        channel: n.channel as QueuedNotification["channel"],
        recipientKind: n.recipient_kind as QueuedNotification["recipientKind"],
        recipientId: n.recipient_id,
        ruleKey: n.rule_key,
        payload: (n.payload ?? {}) as Record<string, string>,
        attempts: n.attempts,
      }),
    )
  },
}

export async function subscribePush(input: {
  customerId: string
  endpoint: string
  p256dh: string
  auth: string
  platform: "android" | "ios" | "desktop" | "other"
}): Promise<void> {
  const { error } = await admin().rpc("push_subscribe", {
    p_customer: input.customerId,
    p_endpoint: input.endpoint,
    p_p256dh: input.p256dh,
    p_auth: input.auth,
    p_platform: input.platform,
  })
  check("push_subscribe", error)
}

export async function unsubscribePush(customerId: string, endpoint: string): Promise<void> {
  const { error } = await admin().rpc("push_unsubscribe", { p_customer: customerId, p_endpoint: endpoint })
  check("push_unsubscribe", error)
}

export async function hasActivePush(customerId: string): Promise<boolean> {
  return (await dbStore.pushTargets(customerId)).length > 0
}

export async function moveSubscriptions(from: string, into: string): Promise<void> {
  const { error } = await admin().rpc("notification_on_customer_merged", { p_from: from, p_into: into })
  check("notification_on_customer_merged", error)
}

export async function forgetCustomer(customerId: string): Promise<void> {
  const { error } = await admin().rpc("notification_forget_customer", { p_customer: customerId })
  check("notification_forget_customer", error)
}

export async function subscribeDevicePush(input: {
  deviceId: string
  endpoint: string
  p256dh: string
  auth: string
  platform: "android" | "ios" | "desktop" | "other"
}): Promise<void> {
  const { error } = await admin().rpc("push_subscribe_device", {
    p_device: input.deviceId,
    p_endpoint: input.endpoint,
    p_p256dh: input.p256dh,
    p_auth: input.auth,
    p_platform: input.platform,
  })
  check("push_subscribe_device", error)
}

export async function unsubscribeDevicePush(deviceId: string): Promise<void> {
  const { error } = await admin().rpc("push_unsubscribe_device", { p_device: deviceId })
  check("push_unsubscribe_device", error)
}

export async function hasDevicePush(deviceId: string): Promise<boolean> {
  return (await dbStore.deviceTargets([deviceId])).length > 0
}

// --- Broadcasts (M9) ---------------------------------------------------------------------------

export type ClaimedBroadcast = {
  id: string
  restaurantId: string
  segment: string
  channels: ("push" | "email")[]
  restaurantName: string
  restaurantActive: boolean
  timeZone: string
}

export async function claimDueBroadcasts(limit: number): Promise<ClaimedBroadcast[]> {
  const { data, error } = await admin().rpc("broadcast_claim_due", { p_limit: limit })
  check("broadcast_claim_due", error)
  const rows = (data ?? []) as {
    id: string
    restaurant_id: string
    segment: string
    channels: ("push" | "email")[]
    restaurant_name: string
    restaurant_active: boolean
    time_zone: string
  }[]
  return rows.map((r) => ({
    id: r.id,
    restaurantId: r.restaurant_id,
    segment: r.segment,
    channels: r.channels,
    restaurantName: r.restaurant_name,
    restaurantActive: r.restaurant_active,
    timeZone: r.time_zone,
  }))
}

export async function enqueueBroadcast(
  broadcastId: string,
  recipients: { customerId: string; channel: "push" | "email" }[],
  /** Null: due now by the database's clock (app and database clocks can differ by seconds). */
  notBefore: Date | null,
): Promise<{ audience: number; capped: number } | null> {
  const { data, error } = await admin().rpc("broadcast_enqueue", {
    p_broadcast: broadcastId,
    p_recipients: recipients.map((r) => ({ customer_id: r.customerId, channel: r.channel })),
    // The generated types don't mark the argument nullable.
    p_not_before: (notBefore?.toISOString() ?? null) as string,
  })
  check("broadcast_enqueue", error)
  const d = data as { result: string; audience?: number; capped?: number }
  return d.result === "enqueued" ? { audience: d.audience ?? 0, capped: d.capped ?? 0 } : null
}

export async function failBroadcast(broadcastId: string, reason: string): Promise<void> {
  const { error } = await admin().rpc("broadcast_fail", { p_broadcast: broadcastId, p_reason: reason })
  check("broadcast_fail", error)
}

/** Updates the counts of broadcasts being sent; returns how many finished. */
export async function settleBroadcasts(): Promise<number> {
  const { data, error } = await admin().rpc("broadcast_settle")
  check("broadcast_settle", error)
  return data ?? 0
}

export type UnsubscribeTarget = {
  customerId: string
  restaurantId: string
  channel: "push" | "email"
  restaurantName: string
  restaurantSlug: string
}

export async function unsubscribeTarget(messageId: string): Promise<UnsubscribeTarget | null> {
  const { data, error } = await admin().rpc("broadcast_unsubscribe_target", { p_notification: messageId })
  check("broadcast_unsubscribe_target", error)
  const d = data as { customer_id: string; restaurant_id: string; channel: "push" | "email"; restaurant_name: string; restaurant_slug: string } | null
  return d
    ? {
        customerId: d.customer_id,
        restaurantId: d.restaurant_id,
        channel: d.channel,
        restaurantName: d.restaurant_name,
        restaurantSlug: d.restaurant_slug,
      }
    : null
}

/** Guests (of these) with at least one browser that takes push. */
export async function customersWithPush(customerIds: string[]): Promise<Set<string>> {
  if (!customerIds.length) return new Set()
  const { data, error } = await admin().rpc("push_customers_with_device", { p_customers: customerIds })
  check("push_customers_with_device", error)
  return new Set((data ?? []) as string[])
}