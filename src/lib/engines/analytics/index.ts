import "server-only"
import { isV2Enabled } from "@/config/flags"
import type { DeliveredEvent, EventHandler } from "@/lib/engines/events"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"

/**
 * Analytics engine (V2, M7; docs/v2/M7-analytics.md). Owns analytics_daily, analytics_hourly and
 * analytics_customer_stats. Reads only the event log: every activity event recomputes its
 * restaurant's local day (idempotent by construction), schedule.daily re-checks the two days
 * before, schedule.weekly publishes analytics.weekly_digest_ready. Dashboards read rollups only
 * and show counts, never people.
 */

export function isAnalyticsEnabled(): boolean {
  return isV2Enabled("ANALYTICS")
}

function admin() {
  const client = createAdminClient()
  if (!client) throw new Error("Analytics engine needs SUPABASE_SERVICE_ROLE_KEY")
  return client
}

function check(name: string, error: { message: string } | null) {
  if (error) throw new Error(`${name} failed: ${error.message}`)
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

/** YYYY-MM-DD minus n days (calendar arithmetic in UTC, no time zone involved). */
export function shiftDate(day: string, days: number): string {
  const d = new Date(`${day}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

async function applyEvent(e: DeliveredEvent) {
  const { error } = await admin().rpc("analytics_apply_event", { p_event: e.id })
  check("analytics_apply_event", error)
}

async function onDaily(e: DeliveredEvent) {
  const today = String(e.payload.date ?? "")
  if (!e.restaurantId || !ISO_DATE.test(today)) return
  for (const back of [2, 1]) {
    const { error } = await admin().rpc("analytics_recompute_day", { p_restaurant: e.restaurantId, p_day: shiftDate(today, -back) })
    check("analytics_recompute_day", error)
  }
}

async function onWeekly(e: DeliveredEvent) {
  const monday = String(e.payload.date ?? "")
  if (!e.restaurantId || !ISO_DATE.test(monday)) return
  const { error } = await admin().rpc("analytics_weekly_digest", { p_restaurant: e.restaurantId, p_monday: monday })
  check("analytics_weekly_digest", error)
}

export function registerAnalyticsHandlers(subscribe: (type: string, handler: string, fn: EventHandler) => void): void {
  const guarded =
    (fn: EventHandler): EventHandler =>
    async (event) => {
      if (isAnalyticsEnabled()) await fn(event)
    }
  subscribe("visit.recorded", "analytics.onVisit", guarded(applyEvent))
  subscribe("stamp.earned", "analytics.onStampEarned", guarded(applyEvent))
  subscribe("reward.issued", "analytics.onRewardIssued", guarded(applyEvent))
  subscribe("reward.redeemed", "analytics.onRewardRedeemed", guarded(applyEvent))
  subscribe("card.completed", "analytics.onCardCompleted", guarded(applyEvent))
  subscribe("order.placed", "analytics.onOrderPlaced", guarded(applyEvent))
  subscribe("order.paid", "analytics.onOrderPaid", guarded(applyEvent))
  subscribe("order.voided", "analytics.onOrderVoided", guarded(applyEvent))
  subscribe("schedule.daily", "analytics.onDaily", guarded(onDaily))
  subscribe("schedule.weekly", "analytics.onWeekly", guarded(onWeekly))
}

// ---------------------------------------------------------------------------------------------
// metrics.getBusiness / getToday / getPeakHours (one call for the dashboard)
// ---------------------------------------------------------------------------------------------

export type GuestTotals = {
  visits: number
  newCustomers: number
  returningCustomers: number
  stampsEarned: number
  rewardsIssued: number
  rewardsRedeemed: number
  cardsCompleted: number
}

export type GuestSummary = {
  /** The caller is a manager limited to their assigned branches. */
  scoped: boolean
  branches: { id: string; name: string }[]
  totals: GuestTotals
  today: { visits: number; stampsEarned: number; rewardsRedeemed: number }
  series: { day: string; visits: number }[]
  /** Visits by ISO weekday (1 = Monday) and local hour; only non-empty cells. */
  peak: { dow: number; hour: number; visits: number }[]
}

type Raw = {
  scoped: boolean
  branches: { id: string; name: string }[]
  totals: Record<string, number>
  today: Record<string, number>
  series: { day: string; visits: number }[] | null
  peak: { dow: number; hour: number; visits: number }[]
}

export type SummaryResult = { ok: true; data: GuestSummary } | { ok: false; reason: "forbidden" | "invalid" }

export async function getGuestSummary(
  restaurantId: string,
  range: { from: string; to: string },
  branchId: string | null,
): Promise<SummaryResult> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc("analytics_guest_summary", {
    p_restaurant: restaurantId,
    p_from: range.from,
    p_to: range.to,
    // null = every branch the caller may see; the generated types don't mark it nullable.
    p_branch: branchId as string,
  })
  if (error) {
    if (error.message === "not_authorized") return { ok: false, reason: "forbidden" }
    if (error.message === "invalid_range") return { ok: false, reason: "invalid" }
    throw new Error(`Failed to load guest analytics: ${error.message}`)
  }
  const raw = data as Raw
  const n = (v: unknown) => (typeof v === "number" ? v : Number(v ?? 0))
  return {
    ok: true,
    data: {
      scoped: raw.scoped,
      branches: raw.branches,
      totals: {
        visits: n(raw.totals.visits),
        newCustomers: n(raw.totals.new_customers),
        returningCustomers: n(raw.totals.returning_customers),
        stampsEarned: n(raw.totals.stamps_earned),
        rewardsIssued: n(raw.totals.rewards_issued),
        rewardsRedeemed: n(raw.totals.rewards_redeemed),
        cardsCompleted: n(raw.totals.cards_completed),
      },
      today: {
        visits: n(raw.today.visits),
        stampsEarned: n(raw.today.stamps_earned),
        rewardsRedeemed: n(raw.today.rewards_redeemed),
      },
      series: (raw.series ?? []).map((s) => ({ day: s.day.slice(0, 10), visits: n(s.visits) })),
      peak: raw.peak.map((p) => ({ dow: n(p.dow), hour: n(p.hour), visits: n(p.visits) })),
    },
  }
}

export type OrderNumbers = {
  currency: string
  totals: { placed: number; paid: number; revenueMinor: number }
  today: { placed: number; paid: number; revenueMinor: number }
  /** Paid orders and their revenue per business day. */
  series: { day: string; orders: number; revenueMinor: number }[]
  topItems: { menuItemId: string; name: string | null; qty: number; orders: number }[]
}

/** Table-order numbers (V2, M8) for owners and managers (managers: their branches only). */
export async function getOrderNumbers(
  restaurantId: string,
  range: { from: string; to: string },
  branchId: string | null,
): Promise<{ ok: true; data: OrderNumbers } | { ok: false; reason: "forbidden" | "invalid" }> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc("analytics_order_summary", {
    p_restaurant: restaurantId,
    p_from: range.from,
    p_to: range.to,
    p_branch: branchId as string,
  })
  if (error) {
    if (error.message === "not_authorized") return { ok: false, reason: "forbidden" }
    if (error.message === "invalid_range") return { ok: false, reason: "invalid" }
    throw new Error(`Failed to load order analytics: ${error.message}`)
  }
  type Count = { orders_placed: number; orders_paid: number; revenue_paid_minor: number }
  const raw = data as {
    currency: string
    totals: Count
    today: Count
    series: { day: string; orders: number; revenue_minor: number }[] | null
    top_items: { menu_item_id: string; name: string | null; qty: number; orders: number }[]
  }
  const n = (v: unknown) => (typeof v === "number" ? v : Number(v ?? 0))
  const count = (c: Count) => ({ placed: n(c.orders_placed), paid: n(c.orders_paid), revenueMinor: n(c.revenue_paid_minor) })
  return {
    ok: true,
    data: {
      currency: raw.currency,
      totals: count(raw.totals),
      today: count(raw.today),
      series: (raw.series ?? []).map((s) => ({ day: s.day.slice(0, 10), orders: n(s.orders), revenueMinor: n(s.revenue_minor) })),
      topItems: raw.top_items.map((t) => ({ menuItemId: t.menu_item_id, name: t.name, qty: n(t.qty), orders: n(t.orders) })),
    },
  }
}

/** The busiest weekday-hour cells, most visits first. */
export function topSlots(peak: GuestSummary["peak"], count = 3): GuestSummary["peak"] {
  return [...peak].sort((a, b) => b.visits - a.visits || a.dow - b.dow || a.hour - b.hour).slice(0, count)
}

/**
 * Read API for the Notification engine (broadcasts, M9): every guest Analytics has seen at this
 * restaurant, and whether the last visit, stamp or order was on or after `since`.
 */
export async function getCustomerRecency(restaurantId: string, since: Date): Promise<Map<string, boolean>> {
  const { data, error } = await admin().rpc("analytics_customer_recency", {
    p_restaurant: restaurantId,
    p_since: since.toISOString(),
  })
  check("analytics_customer_recency", error)
  return new Map((data ?? []).map((r) => [r.customer_id, r.recent]))
}