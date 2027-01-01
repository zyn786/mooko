import { beforeEach, describe, expect, it, vi } from "vitest"
import type { DeliveredEvent, EventHandler } from "@/lib/engines/events"
import type { CartLine } from "@/lib/engines/order/core"

vi.mock("server-only", () => ({}))
vi.mock("next/cache", () => ({ refresh: vi.fn() }))
type RpcResult = { data: unknown; error: { message: string } | null }
const adminRpc = vi.fn<(name: string, args: unknown) => Promise<RpcResult>>(async () => ({ data: null, error: null }))
let orderRows: unknown[] = []
const asked: [string, string, unknown][] = []
/** A stand-in for the query builder: remembers the filters and answers with `orderRows`. */
const table = (name: string) => {
  const query = {
    select: () => query,
    eq: (column: string, value: unknown) => (asked.push([name, column, value]), query),
    in: (column: string, value: unknown) => (asked.push([name, column, value]), query),
    gte: (column: string, value: unknown) => (asked.push([name, column, value]), query),
    order: () => query,
    limit: async () => ({ data: orderRows, error: null }),
  }
  return query
}
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ rpc: adminRpc, from: table }) }))
const userRpc = vi.fn<(name: string, args: unknown) => Promise<RpcResult>>(async () => ({ data: null, error: null }))
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc: userRpc }) }))
const getCurrentCustomer = vi.fn()
const createCustomerProfile = vi.fn()
const getStaffSession = vi.fn()
const getCounterDeviceId = vi.fn()
vi.mock("@/lib/engines/identity", () => ({ getCurrentCustomer, createCustomerProfile, getStaffSession, getCounterDeviceId }))
const addCounterPushDevice = vi.fn()
vi.mock("@/lib/engines/notification", () => ({
  addCounterPushDevice,
  removeCounterPushDevice: vi.fn(),
  getPushPublicKey: () => "BPublicKey",
}))
const rateLimit = vi.fn(async () => true)
vi.mock("@/lib/security/rate-limit", () => ({ rateLimit }))
vi.mock("@/lib/security/request", () => ({ getClientIp: async () => "203.0.113.9", hashIdentifier: (v: string) => `h:${v}` }))
const getSessionUser = vi.fn()
vi.mock("@/features/auth/session", () => ({ getSessionUser }))
const getMyRestaurants = vi.fn()
vi.mock("@/features/restaurants/queries", () => ({ getMyRestaurants }))

const core = await import("@/lib/engines/order/core")
const engine = await import("@/lib/engines/order")
const actions = await import("@/features/orders/actions")

const R = "6f1c0d0e-3b7a-4c1e-9a52-2f0f6c1b9a10"
const B = "1c9d5b2f-7e3a-4a8b-8d4f-6b2c3d4e5f60"
const C = "7a2b3c4d-5e6f-4a1b-8c2d-3e4f5a6b7c8d"
const O = "0b8c4a1e-6d2f-4f7a-9c3e-5a1b2c3d4e5f"
const I = "2dae6c3a-8f4b-4b9c-9e5a-7c3d4e5f6071"
const KEY = "3ebf7d4b-9a5c-4cad-8f6b-8d4e5f607182"

beforeEach(() => {
  vi.clearAllMocks()
  rateLimit.mockResolvedValue(true)
  vi.stubEnv("V2_EVENTS", "on")
  vi.stubEnv("V2_IDENTITY", "on")
  vi.stubEnv("V2_CUSTOMERS", "on")
  vi.stubEnv("V2_ORDERS", "on")
})

describe("order rules (core)", () => {
  const line = (over: Partial<CartLine> = {}): CartLine => ({ menuItemId: I, variant: null, qty: 1, note: null, ...over })

  it("an edited line keeps its place, and joins a line it has become equal to", () => {
    const cart = [line({ variant: "Half" }), line({ variant: "Full", qty: 2 }), line({ note: "no ice" })]
    expect(core.replaceLine(cart, 0, line({ variant: "Half", qty: 4 }))).toEqual([line({ variant: "Half", qty: 4 }), cart[1], cart[2]])
    expect(core.replaceLine(cart, 0, line({ variant: "Full", qty: 1 }))).toEqual([line({ variant: "Full", qty: 3 }), cart[2]])
  })

  it("the quick + adds the option the card's price belongs to", () => {
    const variants = [
      { label: "Full", priceMinor: 220_000 },
      { label: "Half", priceMinor: 120_000 },
    ]
    expect(core.defaultVariant({ variants })).toBe("Half")
    expect(core.defaultVariant({ variants: [] })).toBeNull()
  })

  it("remembers the bag for three hours and ignores anything malformed", () => {
    const at = 1_000_000
    const raw = core.stringifyBag([line({ qty: 2 })], at)
    expect(core.parseBag(raw, at + 60_000)).toEqual([line({ qty: 2 })])
    expect(core.parseBag(raw, at + core.BAG_KEEP_MS + 1)).toEqual([])
    for (const bad of ["", "nope", "[]", "{}", '{"at":1000000,"lines":[{"menuItemId":5,"qty":1},{"menuItemId":"x","qty":0}]}']) {
      expect(core.parseBag(bad, at)).toEqual([])
    }
  })

  it("merges the same item, option and note into one line, capped at 20", () => {
    let cart = core.addToCart([], line({ qty: 2 }))
    cart = core.addToCart(cart, line({ qty: 3, note: "  " }))
    expect(cart).toEqual([line({ qty: 5 })])
    cart = core.addToCart(cart, line({ qty: 30 }))
    expect(cart[0]!.qty).toBe(core.MAX_QTY)
    expect(core.addToCart(cart, line({ variant: "Large" }))).toHaveLength(2)
    expect(core.addToCart(cart, line({ note: "no ice" }))).toHaveLength(2)
  })

  it("stops at 20 lines and removes a line at quantity 0", () => {
    const full = Array.from({ length: core.MAX_LINES }, (_, i) => line({ menuItemId: `item-${i}` }))
    expect(core.addToCart(full, line())).toBe(full)
    expect(core.setQty([line(), line({ variant: "Large" })], 0, 0)).toEqual([line({ variant: "Large" })])
    expect(core.setQty([line()], 0, 99)[0]!.qty).toBe(20)
  })

  it("prices options and refuses one that doesn't exist", () => {
    const plain = { priceMinor: 15000, variants: [] }
    const sized = { priceMinor: 30000, variants: [{ label: "Large", priceMinor: 45000 }] }
    expect(core.unitPrice(plain, null)).toBe(15000)
    expect(core.unitPrice(plain, "Large")).toBeNull()
    expect(core.unitPrice(sized, "Large")).toBe(45000)
    expect(core.unitPrice(sized, null)).toBeNull()
  })

  it("allows only the staff moves in the spec", () => {
    expect(core.canMove("new", "preparing")).toBe(true)
    expect(core.canMove("new", "paid")).toBe(false)
    expect(core.canMove("served", "paid")).toBe(true)
    expect(core.canMove("served", "cancelled")).toBe(false)
    expect(core.canMove("paid", "voided")).toBe(false)
    expect(core.waitedSeconds("2026-12-17T10:00:00Z", new Date("2026-12-17T10:02:05Z"))).toBe(125)
    expect(core.waitedSeconds("2026-12-17T10:00:10Z", new Date("2026-12-17T10:00:00Z"))).toBe(0)
    expect([0, 59, 60, 125, 3599, 3600, 3900].map(core.waitLabel)).toEqual([
      "Just now",
      "Just now",
      "1 min",
      "2 min",
      "59 min",
      "1 h 00 min",
      "1 h 05 min",
    ])
  })
})

describe("orders left open", () => {
  const now = new Date("2027-01-01T12:00:00Z")

  it("counts as old after 12 hours, so an order from just before midnight stays on the board", () => {
    expect(core.isOldOrder("2027-01-01T00:00:01Z", now)).toBe(false)
    expect(core.isOldOrder("2026-12-31T23:59:59Z", now)).toBe(true)
  })

  const raw = (id: string, status: string, hoursAgo: number) => ({
    id,
    ticket: 1,
    status,
    table: "T1",
    total_minor: 100,
    currency: "PKR",
    placed_at: new Date(Date.now() - hoursAgo * 3_600_000).toISOString(),
    items: [],
  })
  const board = (open: unknown[]) => ({
    data: {
      branch_id: B,
      now: new Date().toISOString(),
      can_void: true,
      late_after_seconds: 120,
      open,
      closed: [],
      today: { placed: 0, paid: 0, paid_minor: 0 },
    },
    error: null,
  })

  it("cancels only old orders that were never served", async () => {
    getSessionUser.mockResolvedValue({ id: "u1" })
    userRpc.mockResolvedValueOnce(
      board([raw("old-new", "new", 20), raw("old-making", "preparing", 13), raw("old-served", "served", 20), raw("fresh", "new", 1)]),
    )
    expect(await actions.cancelOldOrdersAction({ restaurantId: R, branchId: B })).toEqual({ ok: true, message: "2 old orders cancelled." })
    const moves = userRpc.mock.calls.filter(([name]) => name === "order_advance").map(([, args]) => args)
    expect(moves).toEqual([
      { p_order: "old-new", p_to: "cancelled", p_reason: "Left open" },
      { p_order: "old-making", p_to: "cancelled", p_reason: "Left open" },
    ])
  })

  it("says so when some could not be cancelled, and needs a session", async () => {
    getSessionUser.mockResolvedValue({ id: "u1" })
    userRpc.mockResolvedValueOnce(board([raw("a", "new", 20), raw("b", "new", 20)]))
    userRpc.mockResolvedValueOnce({ data: null, error: null })
    userRpc.mockResolvedValueOnce({ data: null, error: { message: "invalid_transition" } })
    expect(await actions.cancelOldOrdersAction({ restaurantId: R, branchId: B })).toEqual({
      ok: false,
      error: "1 cancelled, 1 couldn't be. Please try again.",
    })
    userRpc.mockClear()
    getSessionUser.mockResolvedValue(null)
    expect(await actions.cancelOldOrdersAction({ restaurantId: R, branchId: B })).toMatchObject({ ok: false })
    expect(userRpc).not.toHaveBeenCalled()
  })
})

describe("new orders in the navigation", () => {
  it("counts recent new orders per branch the caller may open", async () => {
    userRpc.mockResolvedValueOnce({ data: { used: 1, limit: null, branches: [{ id: B, name: "Main" }], tables: [] }, error: null })
    orderRows = [{ branch_id: B }, { branch_id: B }]
    asked.length = 0
    expect(await engine.newOrderCounts(R)).toEqual({ [B]: 2 })
    expect(asked.slice(0, 3)).toEqual([
      ["orders", "restaurant_id", R],
      ["orders", "branch_id", [B]],
      ["orders", "status", "new"],
    ])
    expect(asked[3]![1]).toBe("placed_at")
  })

  it("is empty for someone who may not see orders, without reading them", async () => {
    userRpc.mockResolvedValueOnce({ data: null, error: { message: "not_authorized" } })
    asked.length = 0
    expect(await engine.newOrderCounts(R)).toEqual({})
    expect(asked).toEqual([])
  })
})

describe("placing an order", () => {
  const items = [{ menuItemId: I, variant: "Large", qty: 2, note: "no ice" }]

  it("creates a profile for a guest without one, then places with the client key", async () => {
    getCurrentCustomer.mockResolvedValue(null)
    createCustomerProfile.mockResolvedValue({ ok: true, data: { id: C } })
    adminRpc.mockResolvedValueOnce({ data: { order_id: O, repeat: false }, error: null })
    expect(await engine.placeOrder({ tag: "ABCDEFGHJK", clientKey: KEY, items, note: "  " })).toEqual({
      ok: true,
      data: { orderId: O },
    })
    expect(createCustomerProfile).toHaveBeenCalledOnce()
    expect(adminRpc).toHaveBeenCalledWith("order_place", {
      p_tag: "abcdefghjk",
      p_customer: C,
      p_client_key: KEY,
      p_items: [{ menu_item_id: I, variant: "Large", qty: 2, note: "no ice" }],
      p_note: null,
    })
    expect(rateLimit).toHaveBeenCalledWith("order:ip:h:203.0.113.9", 30, 600)
  })

  it("uses the existing profile, and explains database refusals", async () => {
    getCurrentCustomer.mockResolvedValue({ id: C })
    adminRpc.mockResolvedValueOnce({ data: null, error: { message: "table_busy" } })
    const res = await engine.placeOrder({ tag: "abcdefghjk", clientKey: KEY, items, note: null })
    expect(createCustomerProfile).not.toHaveBeenCalled()
    expect(res).toEqual({ ok: false, error: expect.stringContaining("3 open orders") })
  })

  it("stops at the per-address limit before touching the database", async () => {
    rateLimit.mockResolvedValueOnce(false)
    expect(await engine.placeOrder({ tag: "abcdefghjk", clientKey: KEY, items, note: null })).toMatchObject({ ok: false })
    expect(adminRpc).not.toHaveBeenCalled()
    expect(getCurrentCustomer).not.toHaveBeenCalled()
  })

  it("shows an order only to the browser that placed it", async () => {
    getCurrentCustomer.mockResolvedValue(null)
    expect(await engine.getMyOrder(O)).toBeNull()
    expect(adminRpc).not.toHaveBeenCalled()
    getCurrentCustomer.mockResolvedValue({ id: C })
    adminRpc.mockResolvedValueOnce({ data: null, error: null })
    expect(await engine.getMyOrder(O)).toBeNull()
    expect(adminRpc).toHaveBeenCalledWith("order_for_customer", { p_order: O, p_customer: C })
  })

  it("rejects bad input and a bad tag in the action, and is off with the flag", async () => {
    expect(await actions.placeOrderAction({ tag: "short", clientKey: KEY, note: null, items })).toMatchObject({ ok: false })
    expect(await actions.placeOrderAction({ tag: "abcdefghjk", clientKey: KEY, note: null, items: [] })).toMatchObject({
      ok: false,
    })
    expect(
      await actions.placeOrderAction({ tag: "abcdefghjk", clientKey: KEY, note: null, items: [{ ...items[0], qty: 21 }] }),
    ).toMatchObject({ ok: false })
    vi.stubEnv("V2_ORDERS", "off")
    expect(await actions.placeOrderAction({ tag: "abcdefghjk", clientKey: KEY, note: null, items })).toEqual({
      ok: false,
      error: "Ordering isn't available.",
    })
    expect(adminRpc).not.toHaveBeenCalled()
  })
})

describe("staff actions", () => {
  it("need a signed-in session; the RPC decides role, device and branch", async () => {
    getSessionUser.mockResolvedValue(null)
    expect(await actions.advanceOrderAction({ orderId: O, to: "served", reason: null })).toMatchObject({ ok: false })
    expect(userRpc).not.toHaveBeenCalled()
    getSessionUser.mockResolvedValue({ id: "u1" })
    userRpc.mockResolvedValueOnce({ data: null, error: { message: "not_authorized" } })
    expect(await actions.advanceOrderAction({ orderId: O, to: "served", reason: null })).toEqual({
      ok: false,
      error: "You can't do that here.",
    })
    expect(userRpc).toHaveBeenCalledWith("order_advance", { p_order: O, p_to: "served", p_reason: null })
  })

  it("can't move an order to voided through advance, and a void needs a reason", async () => {
    getSessionUser.mockResolvedValue({ id: "u1" })
    expect(await actions.advanceOrderAction({ orderId: O, to: "voided", reason: null })).toMatchObject({ ok: false })
    expect(await actions.voidOrderAction({ orderId: O, reason: "x" })).toMatchObject({ ok: false })
    expect(userRpc).not.toHaveBeenCalled()
    expect(await actions.voidOrderAction({ orderId: O, reason: "Charged twice" })).toMatchObject({ ok: true })
    expect(userRpc).toHaveBeenCalledWith("order_void", { p_order: O, p_reason: "Charged twice" })
  })

  it("lets only owners and managers manage tables", async () => {
    getSessionUser.mockResolvedValue({ id: "u1" })
    getMyRestaurants.mockResolvedValue([{ restaurant: { id: R }, role: "staff" }])
    expect(await actions.createTableAction({ restaurantId: R, branchId: B, label: "Table 1" })).toMatchObject({ ok: false })
    expect(userRpc).not.toHaveBeenCalled()
    getMyRestaurants.mockResolvedValue([{ restaurant: { id: R }, role: "manager" }])
    expect(await actions.createTableAction({ restaurantId: R, branchId: B, label: " Table 1 " })).toMatchObject({ ok: true })
    const [name, args] = userRpc.mock.calls[0]!
    expect(name).toBe("order_table_create")
    expect(args).toMatchObject({ p_restaurant: R, p_branch: B, p_label: "Table 1" })
    expect((args as { p_tag: string }).p_tag).toMatch(/^[a-hj-km-np-z2-9]{10}$/)
  })

  it("turns on counter alerts only for a live PIN session on a registered device", async () => {
    const sub = {
      endpoint: "https://push.example/abc",
      keys: { p256dh: "B".repeat(87), auth: "a".repeat(22) },
      platform: "android",
    }
    getStaffSession.mockResolvedValue({ ok: false, reason: "none" })
    expect(await actions.enableCounterAlertsAction(sub)).toMatchObject({ ok: false })
    expect(getCounterDeviceId).not.toHaveBeenCalled()
    getStaffSession.mockResolvedValue({ ok: true })
    getCounterDeviceId.mockResolvedValue("d1")
    expect(await actions.enableCounterAlertsAction(sub)).toMatchObject({ ok: true })
    expect(addCounterPushDevice).toHaveBeenCalledWith("d1", {
      endpoint: sub.endpoint,
      p256dh: sub.keys.p256dh,
      auth: sub.keys.auth,
      platform: "android",
    })
  })
})

describe("order handlers", () => {
  const handlers = new Map<string, EventHandler>()
  engine.registerOrderHandlers((type, name, fn) => handlers.set(`${type}|${name}`, fn))
  const merged: DeliveredEvent = {
    id: "e1000000-0000-4000-8000-000000000001",
    type: "customer.merged",
    restaurantId: null,
    branchId: null,
    actor: { type: "customer", id: C },
    subjectId: C,
    payload: { from_customer_id: O, into_customer_id: C },
    schemaVersion: 1,
    occurredAt: new Date("2026-12-17T09:00:00Z"),
  }

  it("moves a merged guest's orders, and does nothing with the flag off", async () => {
    expect([...handlers.keys()]).toEqual(["customer.merged|order.onCustomerMerged"])
    await handlers.get("customer.merged|order.onCustomerMerged")!(merged)
    expect(adminRpc).toHaveBeenCalledWith("order_on_customer_merged", { p_from: O, p_into: C })
    adminRpc.mockClear()
    vi.stubEnv("V2_ORDERS", "off")
    await handlers.get("customer.merged|order.onCustomerMerged")!(merged)
    expect(adminRpc).not.toHaveBeenCalled()
  })

  it("fails the delivery on a database error so it retries", async () => {
    adminRpc.mockResolvedValueOnce({ data: null, error: { message: "boom" } })
    await expect(handlers.get("customer.merged|order.onCustomerMerged")!(merged)).rejects.toThrow("boom")
  })
})

describe("the guest's visit (getMyVisit)", () => {
  const row = (id: string, status: string, ...items: (string | null)[]) => ({
    id,
    ticket: 14,
    status,
    order_items: items.map((menu_item_id) => ({ menu_item_id })),
  })

  it("has nothing for a guest without a profile", async () => {
    getCurrentCustomer.mockResolvedValue(null)
    expect(await engine.getMyVisit(R)).toEqual({ open: null, past: [] })
  })

  it("gives the newest open order and the dishes of paid orders, each once", async () => {
    getCurrentCustomer.mockResolvedValue({ id: C })
    orderRows = [row("o3", "cancelled", "x"), row("o2", "preparing", "a"), row("o1", "new", "b"), row("o0", "paid", "c", null, "d", "c")]
    asked.length = 0
    expect(await engine.getMyVisit(R)).toEqual({ open: { id: "o2", ticket: 14, status: "preparing" }, past: ["c", "d"] })
    // An order nobody closed is not "being made" half a day later.
    orderRows = [{ ...row("o2", "preparing", "a"), placed_at: new Date(Date.now() - 13 * 3_600_000).toISOString() }]
    expect((await engine.getMyVisit(R)).open).toBeNull()
    asked.splice(2)
    // Only this guest's orders, only at this restaurant.
    expect(asked).toEqual([
      ["orders", "customer_id", C],
      ["orders", "restaurant_id", R],
    ])
  })
})
