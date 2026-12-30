import { createHash } from "node:crypto"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
vi.mock("@/config/env", () => ({ appUrl: "http://localhost:3000", publicEnv: {} }))
const refresh = vi.fn()
const updateTag = vi.fn()
vi.mock("next/cache", () => ({ refresh, updateTag, cacheTag: vi.fn(), cacheLife: vi.fn() }))

const adminRpc = vi.fn()
let ledger: { data: unknown[] | null; error: { message: string } | null } = { data: [], error: null }
const asked: unknown[][] = []
const rows = (name: string) => {
  const query = {
    select: () => query,
    eq: (...args: unknown[]) => (asked.push([name, ...args]), query),
    in: (...args: unknown[]) => (asked.push([name, ...args]), query),
    order: () => query,
    limit: async () => ledger,
  }
  return query
}
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ rpc: adminRpc, from: rows }) }))
const userRpc = vi.fn()
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc: userRpc }) }))
vi.mock("@/lib/qr", () => ({ qrSvgDataUrl: async (text: string) => `data:image/svg+xml;base64,${btoa(text)}` }))

const requireUser = vi.fn(async () => ({ id: "user-1" }))
vi.mock("@/features/auth/session", () => ({ requireUser }))
const getMyRestaurants = vi.fn()
vi.mock("@/features/restaurants/queries", () => ({ getMyRestaurants }))
const getPublicRestaurant = vi.fn()
vi.mock("@/features/public-page/queries", () => ({ getPublicRestaurant }))
const getStaffSession = vi.fn()
const getCurrentCustomer = vi.fn()
const createCustomerProfile = vi.fn()
vi.mock("@/lib/engines/identity", () => ({ getStaffSession, getCurrentCustomer, createCustomerProfile }))

const code = await import("@/lib/loyalty-code")
const core = await import("@/lib/engines/loyalty/core")
const engine = await import("@/lib/engines/loyalty")
const schemas = await import("@/features/loyalty/schemas")
const actions = await import("@/features/loyalty/actions")
const snapshot = await import("@/features/loyalty/card-snapshot")
const { navForRole } = await import("@/components/dashboard/nav-config")
const { isV2Enabled } = await import("@/config/flags")

const R = "11111111-1111-4111-8111-111111111111"
const B = "22222222-2222-4222-8222-222222222222"
const C = "33333333-3333-4333-8333-333333333333"
const K = "44444444-4444-4444-8444-444444444444"
const ON = { V2_EVENTS: "on", V2_IDENTITY: "on", V2_CUSTOMERS: "on", V2_LOYALTY: "on" }

function flags(on: boolean) {
  for (const [k, v] of Object.entries(ON)) vi.stubEnv(k, on ? v : "off")
}

beforeEach(() => {
  flags(true)
  adminRpc.mockReset()
  userRpc.mockReset()
  getMyRestaurants.mockReset()
  getStaffSession.mockReset()
  getCurrentCustomer.mockReset()
  createCustomerProfile.mockReset()
  getPublicRestaurant.mockReset()
  refresh.mockReset()
  updateTag.mockReset()
})
afterEach(() => vi.unstubAllEnvs())

const manager = (role = "owner") => [{ role, restaurant: { id: R, slug: "chai-spot" } }]

describe("card codes", () => {
  it("makes 6-character codes from the no-look-alike alphabet", () => {
    for (let i = 0; i < 50; i++) expect(core.newCounterCode()).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/)
  })

  it("reads scanned QR payloads and forgiving typed codes", () => {
    expect(code.parseCounterCode(code.qrPayload("K7M2QX"))).toBe("K7M2QX")
    expect(code.parseCounterCode(" k7m-2qx ")).toBe("K7M2QX")
    expect(code.parseCounterCode("K7M 2QX")).toBe("K7M2QX")
    expect(code.parseCounterCode("K7M2Q0")).toBeNull() // 0 is not in the alphabet
    expect(code.parseCounterCode("K7M2QXZ")).toBeNull()
    expect(code.parseCounterCode("https://example.com/K7M2QX")).toBeNull()
  })

  it("hashes case-insensitively with a purpose prefix", () => {
    const expected = createHash("sha256").update("counter:K7M2QX").digest("hex")
    expect(core.hashCounterCode("k7m2qx")).toBe(expected)
  })
})

describe("offer headline", () => {
  it("reads per template", () => {
    expect(core.offerHeadline({ template: "visit", stampsRequired: 8, rewardLabel: "Free chai", itemLabel: null })).toBe(
      "After 8 visits: Free chai",
    )
    expect(core.offerHeadline({ template: "buy_x", stampsRequired: 6, rewardLabel: "one free", itemLabel: "coffees" })).toBe(
      "Buy 6 coffees, get one free",
    )
  })
})

describe("schemas", () => {
  const base = {
    restaurantId: R,
    template: "visit",
    stampsRequired: 8,
    rewardLabel: "Free chai",
    itemLabel: "",
    cooldownHours: 4,
    dailyCap: 1,
    stampExpiryDays: null,
    rewardValidDays: 30,
    branchIds: [],
    status: "active",
  }
  it("accepts a visit card and turns an empty item into null", () => {
    const r = schemas.stampCardSchema.safeParse(base)
    expect(r.success && r.data.itemLabel).toBeNull()
  })
  it("needs an item for buy X", () => {
    const r = schemas.stampCardSchema.safeParse({ ...base, template: "buy_x" })
    expect(r.success).toBe(false)
    expect(r.error?.issues[0].path).toEqual(["itemLabel"])
  })
  it("keeps stamps between 2 and 30", () => {
    expect(schemas.stampCardSchema.safeParse({ ...base, stampsRequired: 1 }).success).toBe(false)
    expect(schemas.stampCardSchema.safeParse({ ...base, stampsRequired: 31 }).success).toBe(false)
  })
})

describe("flag", () => {
  it("needs events, identity and customers", () => {
    expect(isV2Enabled("LOYALTY", ON)).toBe(true)
    expect(isV2Enabled("LOYALTY", { ...ON, V2_CUSTOMERS: "off" })).toBe(false)
    expect(isV2Enabled("LOYALTY", { ...ON, V2_IDENTITY: "off" })).toBe(false)
  })
  it("shows the Loyalty nav item to owners and managers only while on", () => {
    const hrefs = (role: "owner" | "manager" | "staff", loyalty: boolean) =>
      navForRole(role, { loyalty }).flatMap((g) => g.items.map((i) => i.href))
    expect(hrefs("owner", true)).toContain("/dashboard/loyalty")
    expect(hrefs("manager", true)).toContain("/dashboard/loyalty")
    expect(hrefs("staff", true)).not.toContain("/dashboard/loyalty")
    expect(hrefs("owner", false)).not.toContain("/dashboard/loyalty")
  })
})

describe("owner actions", () => {
  const card = {
    restaurantId: R,
    template: "visit",
    stampsRequired: 8,
    rewardLabel: "Free chai",
    itemLabel: "",
    cooldownHours: 4,
    dailyCap: 1,
    stampExpiryDays: 365,
    rewardValidDays: 30,
    branchIds: [],
    status: "active",
  }

  it("does nothing while the flag is off", async () => {
    flags(false)
    expect(await actions.saveStampCardAction(card)).toMatchObject({ ok: false })
    expect(userRpc).not.toHaveBeenCalled()
  })

  it("refuses staff members", async () => {
    getMyRestaurants.mockResolvedValue(manager("staff"))
    expect(await actions.saveStampCardAction(card)).toMatchObject({ ok: false, error: expect.stringMatching(/permission/) })
    expect(userRpc).not.toHaveBeenCalled()
  })

  it("saves through the RPC and expires the public page cache", async () => {
    getMyRestaurants.mockResolvedValue(manager())
    userRpc.mockResolvedValue({ data: null, error: null })
    expect(await actions.saveStampCardAction(card)).toMatchObject({ ok: true })
    expect(userRpc).toHaveBeenCalledWith(
      "loyalty_save_program",
      expect.objectContaining({ p_restaurant: R, p_kind: "stamp_card", p_template: "visit", p_item_label: null, p_stamps_required: 8 }),
    )
    expect(updateTag).toHaveBeenCalledWith(`restaurant:${R}`)
    expect(updateTag).toHaveBeenCalledWith("restaurant-slug:chai-spot")
  })

  it("maps RPC errors to readable messages", async () => {
    getMyRestaurants.mockResolvedValue(manager())
    userRpc.mockResolvedValue({ data: null, error: { code: "P0001", message: "invalid_branch" } })
    expect(await actions.saveStampCardAction(card)).toMatchObject({ ok: false, fieldErrors: { branch: expect.any(String) } })
  })

  it("saves a perk without stamp settings", async () => {
    getMyRestaurants.mockResolvedValue(manager("manager"))
    userRpc.mockResolvedValue({ data: null, error: null })
    await actions.savePerkAction({ restaurantId: R, kind: "perk_birthday", rewardLabel: "Free dessert", rewardValidDays: 30, status: "active" })
    expect(userRpc).toHaveBeenCalledWith(
      "loyalty_save_program",
      expect.objectContaining({ p_kind: "perk_birthday", p_template: null, p_stamps_required: null, p_branch_ids: [] }),
    )
  })
})

describe("counter actions", () => {
  const hash = core.hashCounterCode("K7M2QX")

  it("the counter (no branch) needs a live PIN session", async () => {
    getStaffSession.mockResolvedValue({ ok: false, reason: "idle" })
    expect(await actions.counterOpenAction({ code: "K7M2QX", branchId: null })).toMatchObject({ ok: false })
    expect(userRpc).not.toHaveBeenCalled()
  })

  it("the dashboard (branch given) needs an owner or manager", async () => {
    getMyRestaurants.mockResolvedValue(manager("staff"))
    expect(await actions.counterOpenAction({ code: "K7M2QX", branchId: B })).toMatchObject({ ok: false })
    expect(userRpc).not.toHaveBeenCalled()
  })

  it("rejects a malformed code before any RPC", async () => {
    getStaffSession.mockResolvedValue({ ok: true })
    expect(await actions.counterOpenAction({ code: "HELLO!", branchId: null })).toMatchObject({ ok: false, fieldErrors: { code: expect.any(String) } })
    expect(userRpc).not.toHaveBeenCalled()
  })

  it("opens a card by the code's hash, never the code", async () => {
    getStaffSession.mockResolvedValue({ ok: true })
    userRpc.mockResolvedValue({
      data: {
        stamps: 3,
        stamps_required: 8,
        reward_label: "Free chai",
        template: "visit",
        item_label: null,
        can_stamp: false,
        stamp_block: "cooldown",
        verified: true,
        expires_at: "2026-12-16T10:05:00Z",
        rewards: [{ id: K, label: "Free chai", redeem_by: "2027-01-15T00:00:00Z" }],
      },
      error: null,
    })
    const r = await actions.counterOpenAction({ code: "MOOKO-CARD:K7M2QX", branchId: null })
    expect(userRpc).toHaveBeenCalledWith("loyalty_counter_open", { p_code_hash: hash, p_branch: null })
    expect(r).toMatchObject({ ok: true, data: { stamps: 3, canStamp: false, stampBlock: "cooldown", rewards: [{ id: K }] } })
  })

  it("passes the tap's idempotency key and reports a completed card", async () => {
    getMyRestaurants.mockResolvedValue(manager("manager"))
    userRpc.mockResolvedValue({ data: { stamps: 0, rewards_issued: 1, repeat: false }, error: null })
    const r = await actions.counterStampAction({ code: "K7M2QX", branchId: B, key: K })
    expect(userRpc).toHaveBeenCalledWith("loyalty_counter_stamp", { p_code_hash: hash, p_branch: B, p_key: K })
    expect(r).toMatchObject({ ok: true, message: expect.stringMatching(/reward was issued/) })
  })

  it("explains why a stamp was refused", async () => {
    getStaffSession.mockResolvedValue({ ok: true })
    userRpc.mockResolvedValue({ data: null, error: { code: "P0001", message: "daily_cap" } })
    expect(await actions.counterStampAction({ code: "K7M2QX", branchId: null, key: K })).toMatchObject({
      ok: false,
      error: core.STAMP_BLOCK_MESSAGES.daily_cap,
    })
  })

  it("refuses rewards to unverified guests with a clear reason", async () => {
    getStaffSession.mockResolvedValue({ ok: true })
    userRpc.mockResolvedValue({ data: null, error: { code: "P0001", message: "not_verified" } })
    expect(await actions.counterRedeemAction({ code: "K7M2QX", branchId: null, rewardId: K })).toMatchObject({
      ok: false,
      error: expect.stringMatching(/WhatsApp/),
    })
  })
})

describe("guest actions", () => {
  const active = { kind: "active", restaurant: { id: R, slug: "chai-spot" } }

  it("joining creates the profile on opt-in, then the card", async () => {
    getPublicRestaurant.mockResolvedValue(active)
    getCurrentCustomer.mockResolvedValue(null)
    createCustomerProfile.mockResolvedValue({ ok: true, data: { id: C } })
    adminRpc.mockResolvedValue({ data: "card-1", error: null })
    expect(await actions.joinLoyaltyAction({ slug: "Chai-Spot" })).toMatchObject({ ok: true })
    expect(getPublicRestaurant).toHaveBeenCalledWith("chai-spot")
    expect(adminRpc).toHaveBeenCalledWith("loyalty_join", { p_customer: C, p_restaurant: R })
  })

  it("a paused or missing card can't be joined", async () => {
    getPublicRestaurant.mockResolvedValue(active)
    getCurrentCustomer.mockResolvedValue({ id: C })
    adminRpc.mockResolvedValue({ data: null, error: { code: "P0001", message: "program_inactive" } })
    expect(await actions.joinLoyaltyAction({ slug: "chai-spot" })).toMatchObject({ ok: false, error: expect.stringMatching(/no active/) })
  })

  it("a counter code needs the guest's cookie and stores only its hash", async () => {
    getPublicRestaurant.mockResolvedValue(active)
    getCurrentCustomer.mockResolvedValue(null)
    expect(await actions.counterCodeAction({ slug: "chai-spot" })).toMatchObject({ ok: false })

    getCurrentCustomer.mockResolvedValue({ id: C })
    adminRpc.mockResolvedValue({ data: "2026-12-16T10:05:00Z", error: null })
    const r = await actions.counterCodeAction({ slug: "chai-spot" })
    expect(r.ok).toBe(true)
    const issued = r.ok ? r.data! : null
    expect(issued?.code).toMatch(/^[A-Z2-9]{6}$/)
    expect(adminRpc).toHaveBeenCalledWith("loyalty_issue_counter_code", {
      p_customer: C,
      p_restaurant: R,
      p_code_hash: core.hashCounterCode(issued!.code),
    })
    expect(atob(issued!.qr.split(",")[1])).toBe(`MOOKO-CARD:${issued!.code}`)
  })

  it("retries once when a fresh code collides", async () => {
    getPublicRestaurant.mockResolvedValue(active)
    getCurrentCustomer.mockResolvedValue({ id: C })
    adminRpc
      .mockResolvedValueOnce({ data: null, error: { code: "23505", message: "duplicate key" } })
      .mockResolvedValueOnce({ data: "2026-12-16T10:05:00Z", error: null })
    expect(await actions.counterCodeAction({ slug: "chai-spot" })).toMatchObject({ ok: true })
    expect(adminRpc).toHaveBeenCalledTimes(2)
  })
})

describe("live card", () => {
  const active = { kind: "active", restaurant: { id: R, slug: "chai-spot" } }
  const base = { stamps: 1, completedCount: 0, rewards: 0, verified: false }

  it("returns counts and the reward's name, never ids, for the guest's own card", async () => {
    getPublicRestaurant.mockResolvedValue(active)
    getCurrentCustomer.mockResolvedValue({ id: C })
    adminRpc.mockResolvedValue({
      data: {
        offer: null,
        card: { id: "card-1", stamps: 2, completed_count: 1 },
        rewards: [{ id: K, label: "Free chai", redeem_by: "2027-01-15T00:00:00Z" }],
        verified: true,
      },
      error: null,
    })
    expect(await actions.cardSnapshotAction({ slug: "chai-spot" })).toEqual({
      ok: true,
      data: { stamps: 2, completedCount: 1, rewards: 1, reward: "Free chai", verified: true },
    })
    expect(adminRpc).toHaveBeenCalledWith("loyalty_card_view", { p_customer: C, p_restaurant: R })
  })

  it("needs the guest's cookie and the flag", async () => {
    getPublicRestaurant.mockResolvedValue(active)
    getCurrentCustomer.mockResolvedValue(null)
    expect(await actions.cardSnapshotAction({ slug: "chai-spot" })).toMatchObject({ ok: false })
    flags(false)
    getCurrentCustomer.mockResolvedValue({ id: C })
    expect(await actions.cardSnapshotAction({ slug: "chai-spot" })).toMatchObject({ ok: false })
    expect(adminRpc).not.toHaveBeenCalled()
  })

  it("celebrates stamps and full cards, and stays quiet otherwise", () => {
    const celebrate = (before: object, after: object) => snapshot.celebrationOf({ ...base, ...before }, { ...base, ...after }, 5)
    expect(celebrate({}, { stamps: 2 })).toEqual({ stamps: 2, full: false })
    // The card starts again at 0 when it fills up: the guest still sees the last stamp land.
    expect(celebrate({ stamps: 4 }, { stamps: 0, completedCount: 1, rewards: 1 })).toEqual({ stamps: 5, full: true })
    expect(celebrate({ rewards: 1 }, {})).toBeNull() // reward used
    expect(celebrate({}, { stamps: 0 })).toBeNull() // stamps expired or taken back
    expect(celebrate({}, { verified: true })).toBeNull()
    expect(snapshot.sameSnapshot(base, { ...base })).toBe(true)
    expect(snapshot.sameSnapshot(base, { ...base, verified: true })).toBe(false)
  })
})

describe("event handlers", () => {
  function collect() {
    const handlers = new Map<string, (e: unknown) => Promise<void>>()
    engine.registerLoyaltyHandlers((type, name, fn) => handlers.set(`${type}|${name}`, fn as (e: unknown) => Promise<void>))
    return handlers
  }
  const event = (payload: Record<string, unknown>, restaurantId: string | null = null) => ({
    id: K,
    type: "x",
    restaurantId,
    branchId: null,
    actor: { type: "system", id: null },
    subjectId: null,
    payload,
    schemaVersion: 1,
    occurredAt: new Date(),
  })

  it("registers the names the subscription rows use", () => {
    expect([...collect().keys()].sort()).toEqual([
      "customer.birthday|loyalty.onCustomerBirthday",
      "customer.merged|loyalty.onCustomerMerged",
      "customer.verified|loyalty.onCustomerVerified",
      "order.paid|loyalty.onOrderPaid",
      "order.voided|loyalty.onOrderVoided",
      "schedule.daily|loyalty.onDailyExpiry",
    ])
  })

  it("stamps a paid order once per order: the order id, branch and staff member go to the RPC", async () => {
    adminRpc.mockResolvedValue({ data: "stamped", error: null })
    const h = collect()
    const O = "0b8c4a1e-6d2f-4f7a-9c3e-5a1b2c3d4e5f"
    const B = "1c9d5b2f-7e3a-4a8b-8d4f-6b2c3d4e5f60"
    const M = "2dae6c3a-8f4b-4b9c-9e5a-7c3d4e5f6071"
    await h.get("order.paid|loyalty.onOrderPaid")!({
      ...event({ order_id: O, customer_id: C }, R),
      branchId: B,
      actor: { type: "staff", id: M },
    })
    expect(adminRpc).toHaveBeenCalledWith("loyalty_on_order_paid", {
      p_customer: C,
      p_restaurant: R,
      p_branch: B,
      p_order: O,
      p_actor: M,
      p_event: K,
    })
    await h.get("order.voided|loyalty.onOrderVoided")!(event({ order_id: O }, R))
    expect(adminRpc).toHaveBeenCalledWith("loyalty_on_order_voided", { p_order: O, p_event: K })
  })

  it("is a no-op while the flag is off (deliveries don't go dead)", async () => {
    flags(false)
    await collect().get("customer.verified|loyalty.onCustomerVerified")!(event({ customer_id: C }))
    expect(adminRpc).not.toHaveBeenCalled()
  })

  it("passes ids and the event id to the RPC", async () => {
    adminRpc.mockResolvedValue({ data: null, error: null })
    const h = collect()
    await h.get("customer.merged|loyalty.onCustomerMerged")!(event({ from_customer_id: C, into_customer_id: R }))
    expect(adminRpc).toHaveBeenCalledWith("loyalty_on_customer_merged", { p_from: C, p_into: R, p_event: K })
    await h.get("schedule.daily|loyalty.onDailyExpiry")!(event({ date: "2026-12-16" }, R))
    expect(adminRpc).toHaveBeenCalledWith("loyalty_on_daily", { p_restaurant: R, p_date: "2026-12-16", p_event: K })
  })

  it("fails (so the delivery retries) on RPC errors and bad payloads", async () => {
    const h = collect()
    adminRpc.mockResolvedValue({ data: null, error: { message: "boom" } })
    await expect(h.get("customer.verified|loyalty.onCustomerVerified")!(event({ customer_id: C }))).rejects.toThrow(/boom/)
    await expect(h.get("customer.verified|loyalty.onCustomerVerified")!(event({ customer_id: "nope" }))).rejects.toThrow()
  })
})

describe("recent stamps", () => {
  const row = (kind: string, key: string, at: string, after: number) => ({ kind, idempotency_key: key, created_at: at, stamps_after: after })

  it("reads one card's stamps from the ledger, without the ones taken back", async () => {
    asked.length = 0
    ledger = {
      data: [
        row("stamp_reversed", "order:o2:void", "2026-12-30T10:00:00Z", 2),
        row("stamp_earned", "order:o2", "2026-12-30T09:00:00Z", 3),
        row("stamp_earned", "order:o1", "2026-12-29T09:00:00Z", 2),
        row("stamp_earned", "stamp:k1", "2026-12-28T09:00:00Z", 1),
      ],
      error: null,
    }
    expect(await engine.getStamps("card-1")).toEqual([
      { at: "2026-12-29T09:00:00Z", number: 2, from: "order" },
      { at: "2026-12-28T09:00:00Z", number: 1, from: "counter" },
    ])
    expect(asked).toEqual([
      ["loyalty_transactions", "card_id", "card-1"],
      ["loyalty_transactions", "kind", ["stamp_earned", "stamp_reversed"]],
    ])
  })

  it("the card still opens when they can't be read", async () => {
    vi.spyOn(console, "error").mockImplementationOnce(() => {})
    ledger = { data: null, error: { message: "down" } }
    expect(await engine.getStamps("card-1")).toEqual([])
  })
})

describe("what the card says", () => {
  const offer = { template: "visit" as const, stampsRequired: 8, rewardLabel: "Free Coffee", itemLabel: null, perks: [] }
  const card = (over = {}) => ({ stamps: 0, completedCount: 0, rewards: 0, verified: true, ...over })

  it("greets a new card, counts down, and is honest without a connection", () => {
    expect(snapshot.cardSays(offer, null, false)).toBe("Collect 8 stamps, get your free Coffee")
    expect(snapshot.cardSays(offer, card(), false)).toBe("Hi! Your first stamp is one visit away")
    expect(snapshot.cardSays({ ...offer, template: "buy_x", itemLabel: "coffees" }, card(), false)).toBe("Hi! Your card is ready for its first stamp")
    expect(snapshot.cardSays(offer, card({ stamps: 6 }), false)).toBe("2 more to your free Coffee")
    expect(snapshot.cardSays(offer, card({ stamps: 6 }), true)).toBe("No connection. Your stamps are safe")
  })
  it("puts a waiting reward first, also on a paused card", () => {
    expect(snapshot.cardSays(offer, card({ rewards: 1, reward: "Free Coffee" }), false)).toBe("Your free Coffee is ready!")
    expect(snapshot.cardSays(null, card({ stamps: 3 }), false)).toBe("The stamp card is paused. You keep your stamps")
    expect(snapshot.cardSays(null, card({ rewards: 1, reward: "Free Coffee" }), false)).toBe("Your free Coffee is ready!")
  })
  it("explains how stamps are earned from the owner's own rules", () => {
    expect(snapshot.howToEarn(offer, false)).toBe("You get 1 stamp per visit. Show your code at the counter after you order.")
    expect(snapshot.howToEarn({ ...offer, template: "buy_x", itemLabel: "coffees" }, true)).toBe(
      "You get 1 stamp per coffee you buy. Show your code at the counter after you order. Ordered from your table? That order gives 1 stamp once it’s paid.",
    )
  })
})

describe("stamp card layout and dates", () => {
  it("keeps rows even where it can", () => {
    expect([2, 5, 6, 7, 8, 9, 10, 12, 18, 20, 30].map(snapshot.stampColumns)).toEqual([4, 5, 3, 5, 4, 3, 5, 4, 5, 5, 5])
  })
  it("counts the last week of a reward in the restaurant's days", () => {
    const now = new Date("2026-12-31T18:30:00Z") // 23:30 in Karachi
    const until = (iso: string) => snapshot.expiryText(iso, now, "Asia/Karachi")
    expect(until("2027-01-31T10:00:00Z")).toEqual({ text: "Use by 31 January", soon: false })
    expect(until("2027-01-03T10:00:00Z")).toEqual({ text: "3 days left", soon: true })
    expect(until("2026-12-31T19:30:00Z")).toEqual({ text: "1 day left", soon: true })
    expect(until("2026-12-31T18:45:00Z")).toEqual({ text: "Last day today", soon: true })
  })
  it("says today for today's stamp", () => {
    const now = new Date("2026-12-31T18:30:00Z")
    expect(snapshot.stampedAt("2026-12-31T09:15:00Z", now, "Asia/Karachi")).toMatch(/^Today · 2:15\spm$/i)
    expect(snapshot.stampedAt("2026-12-29T09:15:00Z", now, "Asia/Karachi")).toMatch(/^29 Dec · 2:15\spm$/i)
  })
})
