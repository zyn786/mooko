import type { DeliveredEvent } from "@/lib/engines/events"
import type { RenderedEmail, SendResult } from "@/lib/mailer"
import { broadcastEmail, unsubscribeLinks } from "@/lib/mailer/templates"
import {
  ENGAGEMENT_WEEKLY_CAP,
  PUSH_TTL_SECONDS,
  conditionsMatch,
  isQuietHour,
  quietHoursEnd,
  renderTemplate,
  type Facts,
  type PushPayload,
  type Rule,
  type RuleClass,
} from "./core"
import type { PushProvider, PushTarget } from "./push"

/**
 * Notification pipeline (docs/v2/M6-notifications.md): for one event, pick the rule, check the
 * recipient may receive it, send through a provider and record the result. Every dependency is
 * passed in, so the same code runs in the engine and in tests.
 */

/** Events this old are history (e.g. queued while V2 was off): nobody wants the message now. */
export const STALE_AFTER_MS = 24 * 60 * 60 * 1000
/** Deferred sends give up after this many attempts. */
export const MAX_ATTEMPTS = 5

export type RecordResult =
  | {
      result: "recorded" | "duplicate"
      id: string
      status: "queued" | "sent" | "failed" | "suppressed"
      notBefore: string | null
      /** As stored with the first decision, so a resend shows the same text. */
      payload: Record<string, string>
    }
  | { result: "capped" }

export type RecordInput = {
  eventId: string
  ruleKey: string
  templateKey: string
  restaurantId: string | null
  recipientKind: "customer" | "user" | "branch"
  recipientId: string
  channel: "push" | "email"
  class: RuleClass
  weekCap: number | null
  payload: Record<string, string>
  notBefore: Date | null
}

export type QueuedNotification = {
  id: string
  restaurantId: string | null
  channel: "push" | "email"
  recipientKind: "customer" | "user" | "branch"
  recipientId: string
  ruleKey: string
  payload: Record<string, string>
  attempts: number
}

export type Store = {
  rulesFor(restaurantId: string | null, eventType: string): Promise<Rule[]>
  pushTemplates(keys: string[]): Promise<Map<string, { title: string; body: string }>>
  record(input: RecordInput): Promise<RecordResult>
  finish(id: string, status: "sent" | "failed" | "suppressed", reason: string | null, providerId: string | null): Promise<void>
  pushTargets(customerId: string): Promise<(PushTarget & { id: string })[]>
  /** Browsers of these counter devices that turned order alerts on. */
  deviceTargets(deviceIds: string[]): Promise<(PushTarget & { id: string })[]>
  markPush(subscriptionId: string, ok: boolean): Promise<void>
  claimDue(limit: number): Promise<QueuedNotification[]>
  /** People who switched this rule off for the restaurant (e.g. the weekly digest). */
  optedOut(restaurantId: string, ruleKey: string): Promise<Set<string>>
}

export type Deps = {
  store: Store
  push: PushProvider | null
  sendMail: (
    email: RenderedEmail & { to: string; idempotencyKey: string; headers?: Record<string, string> },
  ) => Promise<SendResult>
  hasPushConsent: (customerId: string, restaurantId: string) => Promise<boolean>
  /** Broadcasts: does the guest still want offers on this channel, and (email) where to. */
  broadcastContact: (
    customerId: string,
    restaurantId: string,
    channel: "push" | "email",
  ) => Promise<{ allowed: boolean; email: string | null }>
  now: () => Date
}

/** Thrown when a provider was unreachable: the event is delivered again later. */
export class RetryLater extends Error {}

function isStale(event: DeliveredEvent, now: Date): boolean {
  return now.getTime() - new Date(event.occurredAt).getTime() > STALE_AFTER_MS
}

// ---------------------------------------------------------------------------------------------
// Guest push
// ---------------------------------------------------------------------------------------------

export type CustomerMessage = {
  restaurantId: string
  timeZone: string
  customerId: string
  facts: Facts
  vars: Record<string, string | number>
  /** Where a tap on the notification opens (same-origin path). */
  url: string
}

export type Outcome =
  | { kind: "none"; reason: string }
  | { kind: "duplicate" }
  | { kind: "queued"; ruleKey: string; notBefore: Date }
  | { kind: "sent"; ruleKey: string }
  | { kind: "suppressed"; ruleKey: string; reason: string }

/**
 * One push per event for the guest: the first rule (by priority) that may be sent wins.
 * Engagement rules need the guest's push consent for this restaurant, stay under the weekly cap
 * and wait out quiet hours (a later transactional rule goes now instead, if there is one).
 */
export async function notifyCustomer(deps: Deps, event: DeliveredEvent, msg: CustomerMessage): Promise<Outcome> {
  const now = deps.now()
  if (isStale(event, now)) return { kind: "none", reason: "stale" }
  const rules = (await deps.store.rulesFor(msg.restaurantId, event.type)).filter(
    (r) => r.recipient === "customer" && r.channel === "push" && r.enabled && conditionsMatch(r.conditions, msg.facts),
  )
  if (!rules.length) return { kind: "none", reason: "no_rule" }
  if (!deps.push) return { kind: "none", reason: "push_not_configured" }
  const targets = await deps.store.pushTargets(msg.customerId)
  if (!targets.length) return { kind: "none", reason: "no_device" }

  const templates = await deps.store.pushTemplates(rules.map((r) => r.templateKey))
  const quiet = isQuietHour(now, msg.timeZone)
  let consent: boolean | null = null
  let deferred: Rule | null = null

  const tryRecord = async (rule: Rule, notBefore: Date | null) => {
    const template = templates.get(rule.templateKey)
    if (!template) return null
    const payload: PushPayload = {
      title: renderTemplate(template.title, msg.vars),
      body: renderTemplate(template.body, msg.vars),
      url: msg.url,
      tag: `${rule.ruleKey}:${msg.restaurantId}`,
    }
    return deps.store.record({
      eventId: event.id,
      ruleKey: rule.ruleKey,
      templateKey: rule.templateKey,
      restaurantId: msg.restaurantId,
      recipientKind: "customer",
      recipientId: msg.customerId,
      channel: "push",
      class: rule.class,
      weekCap: rule.class === "engagement" ? ENGAGEMENT_WEEKLY_CAP : null,
      payload,
      notBefore,
    })
  }

  for (const rule of rules) {
    if (rule.class === "engagement") {
      consent ??= await deps.hasPushConsent(msg.customerId, msg.restaurantId)
      if (!consent) continue
      if (quiet) {
        deferred ??= rule
        continue
      }
    }
    const rec = await tryRecord(rule, null)
    if (!rec || rec.result === "capped") continue
    return sendRecorded(deps, rec, rule.ruleKey, () => sendPush(deps, rec.id, rec.payload as PushPayload, targets))
  }

  if (deferred) {
    const notBefore = quietHoursEnd(now, msg.timeZone)
    const rec = await tryRecord(deferred, notBefore)
    if (rec && rec.result !== "capped") {
      if (rec.result === "duplicate" && rec.status !== "queued") return { kind: "duplicate" }
      return { kind: "queued", ruleKey: deferred.ruleKey, notBefore }
    }
  }
  return { kind: "none", reason: consent === false ? "no_consent" : "capped" }
}

/** A recorded decision: send it unless an earlier delivery already finished it. */
async function sendRecorded(
  deps: Deps,
  rec: Exclude<RecordResult, { result: "capped" }>,
  ruleKey: string,
  send: () => Promise<{ status: "sent" | "failed" | "suppressed"; reason: string | null; providerId: string | null }>,
): Promise<Outcome> {
  // Finished before, or waiting for its time (quiet hours): nothing to do now.
  if (rec.result === "duplicate" && (rec.status !== "queued" || rec.notBefore)) return { kind: "duplicate" }
  const out = await send()
  await deps.store.finish(rec.id, out.status, out.reason, out.providerId)
  if (out.status === "sent") return { kind: "sent", ruleKey }
  return { kind: "suppressed", ruleKey, reason: out.reason ?? out.status }
}

async function sendPush(deps: Deps, notificationId: string, payload: PushPayload, targets: (PushTarget & { id: string })[]) {
  if (!targets.length || !deps.push) return { status: "suppressed" as const, reason: "no_device", providerId: null }
  let delivered = 0
  let transient = 0
  for (const t of targets) {
    // Same topic for every resend: the push service keeps one copy.
    const res = await deps.push.send(t, payload, { topic: notificationId.replaceAll("-", ""), ttlSeconds: PUSH_TTL_SECONDS })
    if (res.ok) {
      delivered++
      await deps.store.markPush(t.id, true)
    } else if (res.gone) {
      await deps.store.markPush(t.id, false)
    } else {
      transient++
    }
  }
  if (delivered) return { status: "sent" as const, reason: null, providerId: null }
  if (transient) throw new RetryLater("push service unreachable")
  return { status: "suppressed" as const, reason: "no_device", providerId: null }
}
// ---------------------------------------------------------------------------------------------
// Counter devices of a branch (new order alerts)
// ---------------------------------------------------------------------------------------------

export type BranchMessage = {
  restaurantId: string
  branchId: string
  deviceIds: string[]
  vars: Record<string, string | number>
  url: string
}

/**
 * One push per event to every counter device of the branch that turned alerts on. One decision
 * per event and branch (the unique index), so a redelivery never alerts twice.
 */
export async function notifyDevices(deps: Deps, event: DeliveredEvent, msg: BranchMessage): Promise<Outcome> {
  if (isStale(event, deps.now())) return { kind: "none", reason: "stale" }
  const rule = (await deps.store.rulesFor(msg.restaurantId, event.type)).find(
    (r) => r.recipient === "devices" && r.channel === "push" && r.enabled,
  )
  if (!rule) return { kind: "none", reason: "no_rule" }
  if (!deps.push) return { kind: "none", reason: "push_not_configured" }
  const targets = msg.deviceIds.length ? await deps.store.deviceTargets(msg.deviceIds) : []
  if (!targets.length) return { kind: "none", reason: "no_device" }
  const template = (await deps.store.pushTemplates([rule.templateKey])).get(rule.templateKey)
  if (!template) return { kind: "none", reason: "no_template" }
  const payload: PushPayload = {
    title: renderTemplate(template.title, msg.vars),
    body: renderTemplate(template.body, msg.vars),
    url: msg.url,
    tag: `${rule.ruleKey}:${event.id}`,
  }
  const rec = await deps.store.record({
    eventId: event.id,
    ruleKey: rule.ruleKey,
    templateKey: rule.templateKey,
    restaurantId: msg.restaurantId,
    recipientKind: "branch",
    recipientId: msg.branchId,
    channel: "push",
    class: rule.class,
    weekCap: null,
    payload,
    notBefore: null,
  })
  if (rec.result === "capped") return { kind: "none", reason: "capped" }
  return sendRecorded(deps, rec, rule.ruleKey, () => sendPush(deps, rec.id, rec.payload as PushPayload, targets))
}

// ---------------------------------------------------------------------------------------------
// Email to restaurant users (owners, the new owner)
// ---------------------------------------------------------------------------------------------

export type EmailRecipient = { userId: string; email: string }

/**
 * One email per recipient for an email rule of this event. Unreachable provider: the decision
 * stays queued and the event is delivered again (same idempotency key, so never sent twice).
 */
export async function notifyUsers(
  deps: Deps,
  event: DeliveredEvent,
  restaurantId: string | null,
  recipient: "owners" | "actor",
  recipients: EmailRecipient[],
  render: (templateKey: string) => RenderedEmail | null,
): Promise<Outcome[]> {
  if (isStale(event, deps.now())) return [{ kind: "none", reason: "stale" }]
  const rule = (await deps.store.rulesFor(restaurantId, event.type)).find(
    (r) => r.recipient === recipient && r.channel === "email" && r.enabled,
  )
  if (!rule) return [{ kind: "none", reason: "no_rule" }]
  const optedOut = restaurantId ? await deps.store.optedOut(restaurantId, rule.ruleKey) : new Set<string>()
  const outcomes: Outcome[] = []
  for (const to of recipients) {
    if (optedOut.has(to.userId)) {
      outcomes.push({ kind: "none", reason: "opted_out" })
      continue
    }
    const rec = await deps.store.record({
      eventId: event.id,
      ruleKey: rule.ruleKey,
      templateKey: rule.templateKey,
      restaurantId,
      recipientKind: "user",
      recipientId: to.userId,
      channel: "email",
      class: rule.class,
      weekCap: null,
      payload: {},
      notBefore: null,
    })
    if (rec.result === "capped") continue
    outcomes.push(
      await sendRecorded(deps, rec, rule.ruleKey, async () => {
        const email = render(rule.templateKey)
        if (!email) return { status: "suppressed", reason: "no_template", providerId: null }
        const res = await deps.sendMail({ ...email, to: to.email, idempotencyKey: `${event.id}:${rule.templateKey}:${to.userId}` })
        if (res.sent) return { status: "sent", reason: null, providerId: res.providerId }
        if (res.reason === "unreachable") throw new RetryLater("email provider unreachable")
        return { status: res.reason === "rejected" ? "failed" : "suppressed", reason: res.reason, providerId: null }
      }),
    )
  }
  return outcomes
}

// ---------------------------------------------------------------------------------------------
// Deferred pushes (quiet hours), sent from the cron tick
// ---------------------------------------------------------------------------------------------

export type DueResult = { sent: number; suppressed: number; failed: number; retrying: number }

/** Rule key of broadcast messages (M9): one queued row per guest and channel, keyed by the broadcast id. */
export const BROADCAST_RULE = "broadcast"

type SendOutcome = { status: "sent" | "failed" | "suppressed"; reason: string | null; providerId: string | null }

/**
 * One broadcast message. Consent is checked again here: the guest may have unsubscribed since it
 * was queued. Every message carries its own one-tap unsubscribe (its id is the token).
 */
async function sendBroadcast(deps: Deps, n: QueuedNotification): Promise<SendOutcome> {
  if (!n.restaurantId) return { status: "failed", reason: "unsupported", providerId: null }
  const contact = await deps.broadcastContact(n.recipientId, n.restaurantId, n.channel)
  if (!contact.allowed) return { status: "suppressed", reason: "no_consent", providerId: null }
  const p = n.payload
  const links = unsubscribeLinks(n.id)
  if (n.channel === "push") {
    const payload: PushPayload = {
      title: `${p.restaurant ?? ""} · ${p.title ?? ""}`.replace(/^ · /, ""),
      body: p.body ?? "",
      url: p.url ?? "/",
      tag: p.tag ?? `broadcast:${n.id}`,
      unsubscribe: links.oneClickPath,
    }
    return sendPush(deps, n.id, payload, await deps.store.pushTargets(n.recipientId))
  }
  if (!contact.email) return { status: "suppressed", reason: "no_email", providerId: null }
  const email = broadcastEmail({
    restaurantName: p.restaurant ?? "",
    title: p.title ?? "",
    body: p.body ?? "",
    path: p.url ?? "/",
    unsubscribeUrl: links.page,
  })
  const res = await deps.sendMail({
    ...email,
    to: contact.email,
    idempotencyKey: `broadcast:${n.id}`,
    headers: { "List-Unsubscribe": `<${links.oneClick}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
  })
  if (res.sent) return { status: "sent", reason: null, providerId: res.providerId }
  if (res.reason === "unreachable") throw new RetryLater("email provider unreachable")
  return { status: res.reason === "rejected" ? "failed" : "suppressed", reason: res.reason, providerId: null }
}

export async function sendDue(deps: Deps, limit = 50): Promise<DueResult> {
  const result: DueResult = { sent: 0, suppressed: 0, failed: 0, retrying: 0 }
  const due = await deps.store.claimDue(limit)
  for (const n of due) {
    const broadcast = n.ruleKey === BROADCAST_RULE && n.recipientKind === "customer"
    if (!broadcast && (n.channel !== "push" || n.recipientKind !== "customer")) {
      await deps.store.finish(n.id, "failed", "unsupported", null)
      result.failed++
      continue
    }
    try {
      const out = broadcast
        ? await sendBroadcast(deps, n)
        : await sendPush(deps, n.id, n.payload as PushPayload, await deps.store.pushTargets(n.recipientId))
      await deps.store.finish(n.id, out.status, out.reason, out.providerId)
      result[out.status === "sent" ? "sent" : out.status === "failed" ? "failed" : "suppressed"]++
    } catch (error) {
      if (!(error instanceof RetryLater)) throw error
      if (n.attempts >= MAX_ATTEMPTS) {
        await deps.store.finish(n.id, "failed", "unreachable", null)
        result.failed++
      } else {
        result.retrying++
      }
    }
  }
  return result
}
