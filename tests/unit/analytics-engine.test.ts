import { beforeEach, describe, expect, it, vi } from "vitest"
import type { DeliveredEvent, EventHandler } from "@/lib/engines/events"

vi.mock("server-only", () => ({}))
type RpcResult = { data: unknown; error: { message: string } | null }
const adminRpc = vi.fn<(name: string, args: unknown) => Promise<RpcResult>>(async () => ({ data: null, error: null }))
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ rpc: adminRpc }) }))
const userRpc = vi.fn()
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc: userRpc }) }))

const { getGuestSummary, getOrderNumbers, registerAnalyticsHandlers, shiftDate, topSlots } = await import("@/lib/engines/analytics")

const handlers = new Map<string, EventHandler>()
registerAnalyticsHandlers((type, name, fn) => handlers.set(`${type}|${name}`, fn))

const R = "6f1c0d0e-3b7a-4c1e-9a52-2f0f6c1b9a10"
const event = (type: string, payload: Record<string, unknown> = {}): DeliveredEvent => ({
  id: "e1000000-0000-4000-8000-000000000001",
  type,
  restaurantId: R,
  branchId: null,
  actor: { type: "system", id: null },
  subjectId: null,
  payload: payload as DeliveredEvent["payload"],
  schemaVersion: 1,
  occurredAt: new Date("2026-12-16T09:00:00Z"),
})

beforeEach(() => {
  adminRpc.mockClear()
  userRpc.mockReset()
  vi.stubEnv("V2_EVENTS", "on")
  vi.stubEnv("V2_ANALYTICS", "on")
})

describe("analytics handlers", () => {
  it("subscribes to every activity event and the schedules", () => {
    expect([...handlers.keys()].sort()).toEqual([
      "card.completed|analytics.onCardCompleted",
      "order.paid|analytics.onOrderPaid",
      "order.placed|analytics.onOrderPlaced",
      "order.voided|analytics.onOrderVoided",
      "reward.issued|analytics.onRewardIssued",
      "reward.redeemed|analytics.onRewardRedeemed",
      "schedule.daily|analytics.onDaily",
      "schedule.weekly|analytics.onWeekly",
      "stamp.earned|analytics.onStampEarned",
      "visit.recorded|analytics.onVisit",
    ])
  })

  it("recomputes the event's day; delivering the same event twice gives the same call", async () => {
    const h = handlers.get("stamp.earned|analytics.onStampEarned")!
    await h(event("stamp.earned"))
    await h(event("stamp.earned"))
    expect(adminRpc.mock.calls).toEqual([
      ["analytics_apply_event", { p_event: "e1000000-0000-4000-8000-000000000001" }],
      ["analytics_apply_event", { p_event: "e1000000-0000-4000-8000-000000000001" }],
    ])
  })

  it("re-checks the two days before on schedule.daily and builds the digest on schedule.weekly", async () => {
    await handlers.get("schedule.daily|analytics.onDaily")!(event("schedule.daily", { date: "2026-12-01" }))
    await handlers.get("schedule.weekly|analytics.onWeekly")!(event("schedule.weekly", { date: "2026-12-14" }))
    expect(adminRpc.mock.calls).toEqual([
      ["analytics_recompute_day", { p_restaurant: R, p_day: "2026-11-29" }],
      ["analytics_recompute_day", { p_restaurant: R, p_day: "2026-11-30" }],
      ["analytics_weekly_digest", { p_restaurant: R, p_monday: "2026-12-14" }],
    ])
  })

  it("does nothing while V2_ANALYTICS is off, and fails the delivery on a database error", async () => {
    vi.stubEnv("V2_ANALYTICS", "off")
    await handlers.get("visit.recorded|analytics.onVisit")!(event("visit.recorded"))
    expect(adminRpc).not.toHaveBeenCalled()
    vi.stubEnv("V2_ANALYTICS", "on")
    adminRpc.mockResolvedValueOnce({ data: null, error: { message: "boom" } })
    await expect(handlers.get("visit.recorded|analytics.onVisit")!(event("visit.recorded"))).rejects.toThrow("boom")
  })
})

describe("dashboard read", () => {
  it("maps the summary and reports a branch the caller may not see", async () => {
    userRpc.mockResolvedValueOnce({
      data: {
        scoped: true,
        branches: [{ id: "b1", name: "Gulberg" }],
        totals: { visits: 4, new_customers: 3, returning_customers: 1, stamps_earned: 2, rewards_issued: 1, rewards_redeemed: 1, cards_completed: 1 },
        today: { visits: 1, stamps_earned: 0, rewards_redeemed: 0 },
        series: [{ day: "2026-12-10", visits: 4 }],
        peak: [{ dow: 4, hour: 10, visits: 2 }],
      },
      error: null,
    })
    const res = await getGuestSummary(R, { from: "2026-12-10", to: "2026-12-10" }, null)
    expect(res).toMatchObject({ ok: true, data: { scoped: true, totals: { visits: 4, newCustomers: 3, returningCustomers: 1 } } })
    expect(userRpc).toHaveBeenCalledWith("analytics_guest_summary", { p_restaurant: R, p_from: "2026-12-10", p_to: "2026-12-10", p_branch: null })
    userRpc.mockResolvedValueOnce({ data: null, error: { message: "not_authorized" } })
    expect(await getGuestSummary(R, { from: "2026-12-10", to: "2026-12-10" }, "b2")).toEqual({ ok: false, reason: "forbidden" })
  })

  it("maps table-order numbers (bigint revenue may come back as text)", async () => {
    userRpc.mockResolvedValueOnce({
      data: {
        currency: "PKR",
        totals: { orders_placed: 5, orders_paid: 3, revenue_paid_minor: "1250000" },
        today: { orders_placed: 1, orders_paid: 0, revenue_paid_minor: 0 },
        series: [{ day: "2026-12-10T00:00:00", orders: 3, revenue_minor: 1250000 }],
        top_items: [{ menu_item_id: "i1", name: "Chai", qty: 7, orders: 3 }],
      },
      error: null,
    })
    expect(await getOrderNumbers(R, { from: "2026-12-10", to: "2026-12-10" }, "b1")).toEqual({
      ok: true,
      data: {
        currency: "PKR",
        totals: { placed: 5, paid: 3, revenueMinor: 1250000 },
        today: { placed: 1, paid: 0, revenueMinor: 0 },
        series: [{ day: "2026-12-10", orders: 3, revenueMinor: 1250000 }],
        topItems: [{ menuItemId: "i1", name: "Chai", qty: 7, orders: 3 }],
      },
    })
    expect(userRpc).toHaveBeenCalledWith("analytics_order_summary", { p_restaurant: R, p_from: "2026-12-10", p_to: "2026-12-10", p_branch: "b1" })
    userRpc.mockResolvedValueOnce({ data: null, error: { message: "not_authorized" } })
    expect(await getOrderNumbers(R, { from: "2026-12-10", to: "2026-12-10" }, null)).toEqual({ ok: false, reason: "forbidden" })
  })

  it("shifts calendar dates and ranks the busiest slots", () => {
    expect(shiftDate("2026-03-01", -1)).toBe("2026-02-28")
    expect(shiftDate("2026-12-31", 1)).toBe("2027-01-01")
    expect(
      topSlots([
        { dow: 1, hour: 9, visits: 2 },
        { dow: 5, hour: 20, visits: 7 },
        { dow: 6, hour: 13, visits: 7 },
        { dow: 2, hour: 9, visits: 1 },
      ]).map((s) => `${s.dow}:${s.hour}`),
    ).toEqual(["5:20", "6:13", "1:9"])
  })
})
