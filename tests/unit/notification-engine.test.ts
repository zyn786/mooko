import { beforeEach, describe, expect, it, vi } from "vitest"
import type { DeliveredEvent } from "@/lib/engines/events"
import { conditionsMatch, isQuietHour, quietHoursEnd, renderTemplate, type Rule } from "@/lib/engines/notification/core"
import {
  RetryLater,
  STALE_AFTER_MS,
  notifyCustomer,
  notifyDevices,
  notifyUsers,
  sendDue,
  type Deps,
  type QueuedNotification,
  type RecordInput,
  type RecordResult,
  type Store,
} from "@/lib/engines/notification/pipeline"
import type { PushProvider, PushTarget } from "@/lib/engines/notification/push"

// 14:00 in Karachi (UTC+5), and 23:30 there.
const DAY = new Date("2026-12-16T09:00:00Z")
const NIGHT = new Date("2026-12-16T18:30:00Z")
const TZ = "Asia/Karachi"

describe("core rules", () => {
  it("matches conditions and never matches an unknown one", () => {
    expect(conditionsMatch({ stamps_left: 1 }, { stampsLeft: 1 })).toBe(true)
    expect(conditionsMatch({ stamps_left: 1 }, { stampsLeft: 2 })).toBe(false)
    expect(conditionsMatch({ stamps_left_min: 1 }, { stampsLeft: 0 })).toBe(false)
    expect(conditionsMatch({ stamps_left_min: 1 }, { stampsLeft: 3 })).toBe(true)
    expect(conditionsMatch({ kinds: ["perk_birthday"] }, { kind: "perk_birthday" })).toBe(true)
    expect(conditionsMatch({ kinds: ["perk_birthday"] }, { kind: "stamp_card" })).toBe(false)
    expect(conditionsMatch({ visits_min: 3 }, { stampsLeft: 3 })).toBe(false)
    expect(conditionsMatch({}, {})).toBe(true)
  })

  it("renders placeholders as plain text", () => {
    expect(renderTemplate("{{restaurant}}: {{ stamps }} of {{required}}", { restaurant: "Cafe", stamps: 3, required: 8 })).toBe(
      "Cafe: 3 of 8",
    )
    expect(renderTemplate("Hi {{missing}} there", {})).toBe("Hi there")
  })

  it("knows quiet hours in the restaurant's time zone and when they end", () => {
    expect(isQuietHour(DAY, TZ)).toBe(false)
    expect(isQuietHour(NIGHT, TZ)).toBe(true)
    expect(isQuietHour(new Date("2026-12-16T03:00:00Z"), TZ)).toBe(false) // 08:00 local
    expect(isQuietHour(new Date("2026-12-16T17:00:00Z"), TZ)).toBe(true) // 22:00 local
    // 23:30 local → 08:00 local next day = 03:00 UTC
    expect(quietHoursEnd(NIGHT, TZ).toISOString()).toBe("2026-12-17T03:00:00.000Z")
    // 06:00 local (01:00 UTC) → 08:00 local the same day
    expect(quietHoursEnd(new Date("2026-12-16T01:00:00Z"), TZ).toISOString()).toBe("2026-12-16T03:00:00.000Z")
    expect(isQuietHour(new Date("2026-12-16T01:00:00Z"), TZ)).toBe(true)
  })
})

// ---------------------------------------------------------------------------------------------

const rule = (r: Partial<Rule> & Pick<Rule, "ruleKey" | "class">): Rule => ({
  templateKey: r.ruleKey,
  channel: "push",
  recipient: "customer",
  conditions: {},
  enabled: true,
  ...r,
})

const STAMP_RULES = [
  rule({ ruleKey: "stamp_one_left", class: "engagement", conditions: { stamps_left: 1 } }),
  rule({ ruleKey: "stamp_earned", class: "transactional", conditions: { stamps_left_min: 1 } }),
]

function fakeStore(rules: Rule[], opts: { capped?: boolean; targets?: number; optedOut?: string[]; devices?: boolean } = {}) {
  const rows = new Map<string, { id: string; input: RecordInput; status: string }>()
  const finished: { id: string; status: string; reason: string | null }[] = []
  const marked: { id: string; ok: boolean }[] = []
  const store: Store = {
    rulesFor: vi.fn(async () => rules),
    pushTemplates: vi.fn(async (keys: string[]) => new Map(keys.map((k) => [k, { title: "{{restaurant}}", body: `${k}: {{left}} left` }]))),
    record: vi.fn(async (input: RecordInput): Promise<RecordResult> => {
      const key = `${input.eventId}:${input.recipientId}:${input.channel}`
      const existing = rows.get(key)
      if (existing) {
        return {
          result: "duplicate",
          id: existing.id,
          status: existing.status as "queued",
          notBefore: existing.input.notBefore?.toISOString() ?? null,
          payload: existing.input.payload,
        }
      }
      if (opts.capped && input.class === "engagement") return { result: "capped" }
      const row = { id: `n-${rows.size + 1}-0000-0000`, input, status: "queued" }
      rows.set(key, row)
      return { result: "recorded", id: row.id, status: "queued", notBefore: input.notBefore?.toISOString() ?? null, payload: input.payload }
    }),
    finish: vi.fn(async (id, status, reason) => {
      finished.push({ id, status, reason })
      for (const r of rows.values()) if (r.id === id) r.status = status
    }),
    pushTargets: vi.fn(async () =>
      Array.from({ length: opts.targets ?? 1 }, (_, i) => ({ id: `s${i}`, endpoint: `https://push/${i}`, p256dh: "k", auth: "a" })),
    ),
    markPush: vi.fn(async (id, ok) => void marked.push({ id, ok })),
    claimDue: vi.fn(async (): Promise<QueuedNotification[]> => []),
    optedOut: vi.fn(async () => new Set<string>(opts.optedOut ?? [])),
    deviceTargets: vi.fn(async (): Promise<(PushTarget & { id: string })[]> => (opts.devices ? [{ id: "d1", endpoint: "https://push.example/d1", p256dh: "k", auth: "a" }] : [])),
  }
  return { store, rows, finished, marked }
}

function makeDeps(store: Store, over: Partial<Deps> = {}): Deps & { push: PushProvider & { send: ReturnType<typeof vi.fn> } } {
  const push = { send: vi.fn(async () => ({ ok: true as const, status: 201 })) }
  return {
    store,
    push,
    sendMail: vi.fn(async () => ({ sent: true as const, providerId: "re_1" })),
    hasPushConsent: vi.fn(async () => true),
    broadcastContact: vi.fn(async () => ({ allowed: true, email: "guest@example.com" })),
    now: () => DAY,
    ...over,
  } as Deps & { push: PushProvider & { send: ReturnType<typeof vi.fn> } }
}

const event = (over: Partial<DeliveredEvent> = {}): DeliveredEvent => ({
  id: "e1000000-0000-4000-8000-000000000001",
  type: "stamp.earned",
  restaurantId: "r1",
  branchId: null,
  actor: { type: "staff", id: null },
  subjectId: null,
  payload: {},
  schemaVersion: 1,
  occurredAt: DAY,
  ...over,
})

const msg = (stampsLeft: number) => ({
  restaurantId: "r1",
  timeZone: TZ,
  customerId: "c1",
  facts: { stampsLeft },
  vars: { restaurant: "Cafe", left: stampsLeft },
  url: "/me/card/cafe",
})

describe("notifyCustomer", () => {
  let s: ReturnType<typeof fakeStore>
  beforeEach(() => {
    s = fakeStore(STAMP_RULES)
  })

  it("sends the first matching rule only (one push per event)", async () => {
    const deps = makeDeps(s.store)
    expect(await notifyCustomer(deps, event(), msg(1))).toEqual({ kind: "sent", ruleKey: "stamp_one_left" })
    expect(deps.push.send).toHaveBeenCalledTimes(1)
    expect(deps.push.send.mock.calls[0][1]).toMatchObject({ title: "Cafe", body: "stamp_one_left: 1 left", url: "/me/card/cafe" })
    expect(deps.push.send.mock.calls[0][2]).toEqual({ topic: "n100000000", ttlSeconds: 86400 })
    expect(s.finished).toEqual([{ id: "n-1-0000-0000", status: "sent", reason: null }])
  })

  it("is idempotent on the event id: a redelivery sends nothing", async () => {
    const deps = makeDeps(s.store)
    await notifyCustomer(deps, event(), msg(3))
    expect(await notifyCustomer(deps, event(), msg(3))).toEqual({ kind: "duplicate" })
    expect(deps.push.send).toHaveBeenCalledTimes(1)
  })

  it("resends a decision that crashed before it was sent", async () => {
    const deps = makeDeps(s.store)
    deps.push.send.mockRejectedValueOnce(new Error("crash"))
    await expect(notifyCustomer(deps, event(), msg(3))).rejects.toThrow("crash")
    expect(await notifyCustomer(deps, event(), msg(3))).toEqual({ kind: "sent", ruleKey: "stamp_earned" })
  })

  it("falls back to the transactional rule without engagement consent", async () => {
    const deps = makeDeps(s.store, { hasPushConsent: vi.fn(async () => false) })
    expect(await notifyCustomer(deps, event(), msg(1))).toEqual({ kind: "sent", ruleKey: "stamp_earned" })
  })

  it("falls back to the transactional rule when the weekly cap is reached", async () => {
    const capped = fakeStore(STAMP_RULES, { capped: true })
    expect(await notifyCustomer(makeDeps(capped.store), event(), msg(1))).toEqual({ kind: "sent", ruleKey: "stamp_earned" })
  })

  it("sends the transactional rule at night instead of waking the guest with a reminder", async () => {
    const deps = makeDeps(s.store, { now: () => NIGHT })
    expect(await notifyCustomer(deps, { ...event(), occurredAt: NIGHT }, msg(1))).toEqual({
      kind: "sent",
      ruleKey: "stamp_earned",
    })
  })

  it("holds an engagement-only message until 08:00", async () => {
    const birthday = fakeStore([rule({ ruleKey: "birthday_treat", class: "engagement" })])
    const deps = makeDeps(birthday.store, { now: () => NIGHT })
    const out = await notifyCustomer(deps, { ...event(), occurredAt: NIGHT }, msg(0))
    expect(out).toEqual({ kind: "queued", ruleKey: "birthday_treat", notBefore: new Date("2026-12-17T03:00:00.000Z") })
    expect(deps.push.send).not.toHaveBeenCalled()
  })

  it("skips disabled rules, rules that don't match, and guests without a device", async () => {
    const off = fakeStore([{ ...STAMP_RULES[1], enabled: false }])
    expect(await notifyCustomer(makeDeps(off.store), event(), msg(3))).toEqual({ kind: "none", reason: "no_rule" })
    expect(await notifyCustomer(makeDeps(s.store), event(), msg(0))).toEqual({ kind: "none", reason: "no_rule" })
    const none = fakeStore(STAMP_RULES, { targets: 0 })
    expect(await notifyCustomer(makeDeps(none.store), event(), msg(3))).toEqual({ kind: "none", reason: "no_device" })
    expect(await notifyCustomer(makeDeps(s.store, { push: null }), event(), msg(3))).toEqual({
      kind: "none",
      reason: "push_not_configured",
    })
  })

  it("ignores stale events (queued while notifications were off)", async () => {
    const old = new Date(DAY.getTime() - STALE_AFTER_MS - 1000)
    expect(await notifyCustomer(makeDeps(s.store), event({ occurredAt: old }), msg(3))).toEqual({ kind: "none", reason: "stale" })
    expect(s.store.record).not.toHaveBeenCalled()
  })

  it("revokes gone subscriptions and retries later when the push service is down", async () => {
    const two = fakeStore(STAMP_RULES, { targets: 2 })
    const deps = makeDeps(two.store)
    deps.push.send.mockResolvedValueOnce({ ok: false, gone: true, status: 410 }).mockResolvedValueOnce({ ok: true, status: 201 })
    expect(await notifyCustomer(deps, event(), msg(3))).toMatchObject({ kind: "sent" })
    expect(two.marked).toEqual([
      { id: "s0", ok: false },
      { id: "s1", ok: true },
    ])

    const down = fakeStore(STAMP_RULES)
    const d2 = makeDeps(down.store)
    d2.push.send.mockResolvedValue({ ok: false, gone: false, status: 503 })
    await expect(notifyCustomer(d2, event(), msg(3))).rejects.toBeInstanceOf(RetryLater)
    expect(down.finished).toEqual([])
  })
})

describe("notifyDevices (new order alerts)", () => {
  const deviceRule = rule({ ruleKey: "order_placed", class: "transactional", recipient: "devices" })
  const order = { restaurantId: "r1", branchId: "b1", deviceIds: ["d1"], vars: { restaurant: "Cafe", left: 0 }, url: "/staff" }

  it("pushes once to the branch's counter devices, recorded per branch", async () => {
    const s = fakeStore([deviceRule], { devices: true })
    const deps = makeDeps(s.store)
    const e = event({ type: "order.placed" })
    expect(await notifyDevices(deps, e, order)).toEqual({ kind: "sent", ruleKey: "order_placed" })
    expect(await notifyDevices(deps, e, order)).toEqual({ kind: "duplicate" })
    expect(deps.push.send).toHaveBeenCalledTimes(1)
    expect(deps.push.send.mock.calls[0][0]).toMatchObject({ endpoint: "https://push.example/d1" })
    expect(deps.push.send.mock.calls[0][1]).toMatchObject({ url: "/staff", tag: "order_placed:e1000000-0000-4000-8000-000000000001" })
    expect(s.store.record).toHaveBeenCalledWith(expect.objectContaining({ recipientKind: "branch", recipientId: "b1", weekCap: null }))
  })

  it("does nothing without a device rule, a registered device or a push provider", async () => {
    const noRule = fakeStore([rule({ ruleKey: "order_placed", class: "transactional" })], { devices: true })
    expect(await notifyDevices(makeDeps(noRule.store), event({ type: "order.placed" }), order)).toEqual({ kind: "none", reason: "no_rule" })
    const noDevice = fakeStore([deviceRule])
    expect(await notifyDevices(makeDeps(noDevice.store), event({ type: "order.placed" }), order)).toEqual({ kind: "none", reason: "no_device" })
    expect(await notifyDevices(makeDeps(noDevice.store), event({ type: "order.placed" }), { ...order, deviceIds: [] })).toEqual({
      kind: "none",
      reason: "no_device",
    })
    expect(noDevice.store.deviceTargets).toHaveBeenCalledTimes(1)
    const withDevice = fakeStore([deviceRule], { devices: true })
    expect(await notifyDevices(makeDeps(withDevice.store, { push: null }), event({ type: "order.placed" }), order)).toEqual({
      kind: "none",
      reason: "push_not_configured",
    })
  })
})

describe("notifyUsers", () => {
  const emailRule = rule({ ruleKey: "pin_locked", class: "transactional", channel: "email", recipient: "owners" })
  const render = () => ({ subject: "s", html: "<p>h</p>", text: "t" })
  const owners = [
    { userId: "u1", email: "a@x.pk" },
    { userId: "u2", email: "b@x.pk" },
  ]

  it("emails each owner once with a per-recipient idempotency key", async () => {
    const s = fakeStore([emailRule])
    const deps = makeDeps(s.store)
    const e = event({ type: "staff.pin_locked" })
    await notifyUsers(deps, e, "r1", "owners", owners, render)
    await notifyUsers(deps, e, "r1", "owners", owners, render)
    expect(deps.sendMail).toHaveBeenCalledTimes(2)
    expect(vi.mocked(deps.sendMail).mock.calls.map((c) => c[0].idempotencyKey)).toEqual([
      `${e.id}:pin_locked:u1`,
      `${e.id}:pin_locked:u2`,
    ])
  })

  it("skips owners who switched the rule off (weekly digest)", async () => {
    const digest = rule({ ruleKey: "weekly_digest", class: "transactional", channel: "email", recipient: "owners" })
    const s = fakeStore([digest], { optedOut: ["u2"] })
    const deps = makeDeps(s.store)
    const out = await notifyUsers(deps, event({ type: "analytics.weekly_digest_ready" }), "r1", "owners", owners, render)
    expect(out).toEqual([
      { kind: "sent", ruleKey: "weekly_digest" },
      { kind: "none", reason: "opted_out" },
    ])
    expect(vi.mocked(deps.sendMail).mock.calls.map((c) => c[0].to)).toEqual(["a@x.pk"])
  })
  it("records test addresses and missing config as suppressed, and retries an unreachable provider", async () => {
    const s = fakeStore([emailRule])
    const deps = makeDeps(s.store, { sendMail: vi.fn(async () => ({ sent: false as const, reason: "not_configured" as const })) })
    expect(await notifyUsers(deps, event(), "r1", "owners", owners.slice(0, 1), render)).toEqual([
      { kind: "suppressed", ruleKey: "pin_locked", reason: "not_configured" },
    ])
    const s2 = fakeStore([emailRule])
    const d2 = makeDeps(s2.store, { sendMail: vi.fn(async () => ({ sent: false as const, reason: "unreachable" as const })) })
    await expect(notifyUsers(d2, event(), "r1", "owners", owners.slice(0, 1), render)).rejects.toBeInstanceOf(RetryLater)
  })
})

describe("sendDue", () => {
  it("sends held messages and gives up after 5 attempts", async () => {
    const s = fakeStore([])
    const due = (id: string, attempts: number): QueuedNotification => ({
      id,
      restaurantId: "r1",
      channel: "push",
      recipientKind: "customer",
      recipientId: "c1",
      ruleKey: "birthday_treat",
      payload: { title: "t", body: "b", url: "/me", tag: "x" },
      attempts,
    })
    vi.mocked(s.store.claimDue).mockResolvedValue([due("a", 1), due("b", 5)])
    const deps = makeDeps(s.store)
    deps.push.send.mockResolvedValueOnce({ ok: true, status: 201 }).mockResolvedValueOnce({ ok: false, gone: false, status: 0 })
    expect(await sendDue(deps)).toEqual({ sent: 1, suppressed: 0, failed: 1, retrying: 0 })
    expect(s.finished).toEqual([
      { id: "a", status: "sent", reason: null },
      { id: "b", status: "failed", reason: "unreachable" },
    ])
  })
})

describe("sendDue: broadcast messages", () => {
  const ID = "0b8c4a1e-6d2f-4f7a-9c3e-5a1b2c3d4e5f"
  const msg = (channel: "push" | "email"): QueuedNotification => ({
    id: ID,
    restaurantId: "r1",
    channel,
    recipientKind: "customer",
    recipientId: "c1",
    ruleKey: "broadcast",
    payload: { title: "Weekend", body: "Two for one", url: "/b/cafe", tag: "broadcast:b1", restaurant: "Cafe" },
    attempts: 1,
  })

  it("pushes with the restaurant in the title and a one-tap unsubscribe path", async () => {
    const s = fakeStore([])
    vi.mocked(s.store.claimDue).mockResolvedValue([msg("push")])
    const deps = makeDeps(s.store)
    expect(await sendDue(deps)).toEqual({ sent: 1, suppressed: 0, failed: 0, retrying: 0 })
    expect(deps.broadcastContact).toHaveBeenCalledWith("c1", "r1", "push")
    expect(deps.push.send.mock.calls[0][1]).toEqual({
      title: "Cafe · Weekend",
      body: "Two for one",
      url: "/b/cafe",
      tag: "broadcast:b1",
      unsubscribe: `/api/unsubscribe/${ID}`,
    })
  })

  it("emails with List-Unsubscribe headers and an idempotency key", async () => {
    const s = fakeStore([])
    vi.mocked(s.store.claimDue).mockResolvedValue([msg("email")])
    const deps = makeDeps(s.store)
    await sendDue(deps)
    const sent = vi.mocked(deps.sendMail).mock.calls[0]![0]
    expect(sent.to).toBe("guest@example.com")
    expect(sent.idempotencyKey).toBe(`broadcast:${ID}`)
    expect(sent.headers?.["List-Unsubscribe"]).toMatch(new RegExp(`^<https?://.+/api/unsubscribe/${ID}>$`))
    expect(sent.headers?.["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click")
    expect(sent.subject).toBe("Cafe: Weekend")
    expect(s.finished).toEqual([{ id: ID, status: "sent", reason: null }])
  })

  it("skips guests who unsubscribed after it was queued", async () => {
    const s = fakeStore([])
    vi.mocked(s.store.claimDue).mockResolvedValue([msg("email"), { ...msg("push"), id: "n2" }])
    const deps = makeDeps(s.store, { broadcastContact: vi.fn(async () => ({ allowed: false, email: null })) })
    expect(await sendDue(deps)).toEqual({ sent: 0, suppressed: 2, failed: 0, retrying: 0 })
    expect(deps.sendMail).not.toHaveBeenCalled()
    expect(deps.push.send).not.toHaveBeenCalled()
    expect(s.finished.map((f) => f.reason)).toEqual(["no_consent", "no_consent"])
  })

  it("retries when the email provider is unreachable and counts rejections as failed", async () => {
    const s = fakeStore([])
    vi.mocked(s.store.claimDue).mockResolvedValue([msg("email")])
    const down = makeDeps(s.store, { sendMail: vi.fn(async () => ({ sent: false as const, reason: "unreachable" as const })) })
    expect(await sendDue(down)).toEqual({ sent: 0, suppressed: 0, failed: 0, retrying: 1 })
    const s2 = fakeStore([])
    vi.mocked(s2.store.claimDue).mockResolvedValue([msg("email")])
    const bad = makeDeps(s2.store, { sendMail: vi.fn(async () => ({ sent: false as const, reason: "rejected" as const })) })
    expect(await sendDue(bad)).toEqual({ sent: 0, suppressed: 0, failed: 1, retrying: 0 })
  })
})