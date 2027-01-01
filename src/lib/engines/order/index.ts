import "server-only"
import { isV2Enabled } from "@/config/flags"
import { generateCode } from "@/features/access-points/code"
import type { DeliveredEvent, EventHandler } from "@/lib/engines/events"
import { createCustomerProfile, getCurrentCustomer } from "@/lib/engines/identity"
import { friendlyDbError } from "@/lib/errors"
import { getClientIp, hashIdentifier } from "@/lib/security/request"
import { rateLimit } from "@/lib/security/rate-limit"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"
import { canMove, isOldOrder, OLD_AFTER_MS, OPEN_STATUSES, type CartLine, type OrderStatus } from "./core"

/**
 * Order engine (V2, M8; docs/v2/M8-orders.md). Owns order_tables, orders, order_items and
 * order_status_history. Guests order from a table tag (no payment), staff move orders through
 * new → preparing → served → paid, owners and managers void. Publishes order.* events; Loyalty,
 * Notifications and Analytics react to them. Off while V2_ORDERS is off.
 */

export * from "./core"

export function isOrdersEnabled(): boolean {
  return isV2Enabled("ORDERS")
}

export type Result<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; error: string; field?: string }

const UNAVAILABLE = "Ordering isn't available right now. Please ask the staff."

const ORDER_ERRORS: Record<string, string> = {
  not_authorized: "You can't do that here.",
  invalid_branch: "Choose a branch you work at.",
  rate_limited: "Too many requests. Wait a moment and try again.",
  table_not_found: "This table tag isn't active. Please ask the staff.",
  table_busy: "This table already has 3 open orders. Please ask the staff.",
  item_unavailable: "Something in your order just sold out. Check the order and try again.",
  invalid_items: "Your order couldn't be read. Check it and try again.",
  invalid_note: "Notes can be up to 140 characters.",
  too_late: "The staff already accepted this order, so it can't be cancelled here. Please ask them.",
  invalid_transition: "This order has moved on. The board will refresh.",
  invalid_reason: "Give a reason (3 to 140 characters).",
  label_taken: "A table with that name already exists in this branch.",
  has_orders: "This table has orders, so it can't be deleted. Switch it off instead.",
  plan_limit_reached: "Your plan's table limit is reached. Switch off a table or upgrade the plan.",
  not_found: "We couldn't find that order.",
}

function fail(error: { message?: string; code?: string; details?: string | null; hint?: string | null }, context: string) {
  const known = ORDER_ERRORS[error.message ?? ""]
  return { ok: false as const, error: known ?? friendlyDbError(error, context) }
}

function admin() {
  const client = createAdminClient()
  if (!client) throw new Error("Order engine needs SUPABASE_SERVICE_ROLE_KEY")
  return client
}

// ---------------------------------------------------------------------------------------------
// Shapes
// ---------------------------------------------------------------------------------------------

export type OrderLine = { name: string; variant: string | null; qty: number; unitPriceMinor: number; lineTotalMinor: number; note: string | null }

export type OrderView = {
  id: string
  ticket: number
  status: OrderStatus
  table: string
  totalMinor: number
  currency: string
  note: string | null
  placedAt: string
  acceptedAt: string | null
  servedAt: string | null
  paidAt: string | null
  closedAt: string | null
  closeReason: string | null
  items: OrderLine[]
}

type RawOrder = {
  id: string
  ticket: number
  status: OrderStatus
  table: string | null
  total_minor: number
  currency: string
  note: string | null
  placed_at: string
  accepted_at: string | null
  served_at: string | null
  paid_at: string | null
  closed_at: string | null
  close_reason: string | null
  items: { name: string; variant: string | null; qty: number; unit_price_minor: number; line_total_minor: number; note: string | null }[] | null
}

function toOrder(r: RawOrder): OrderView {
  return {
    id: r.id,
    ticket: r.ticket,
    status: r.status,
    table: r.table ?? "",
    totalMinor: Number(r.total_minor),
    currency: r.currency,
    note: r.note,
    placedAt: r.placed_at,
    acceptedAt: r.accepted_at,
    servedAt: r.served_at,
    paidAt: r.paid_at,
    closedAt: r.closed_at,
    closeReason: r.close_reason,
    items: (r.items ?? []).map((i) => ({
      name: i.name,
      variant: i.variant,
      qty: i.qty,
      unitPriceMinor: Number(i.unit_price_minor),
      lineTotalMinor: Number(i.line_total_minor),
      note: i.note,
    })),
  }
}

// ---------------------------------------------------------------------------------------------
// Guests: tables.resolve, orders.place, orders.get, orders.cancel
// ---------------------------------------------------------------------------------------------

export type TableInfo = {
  tableId: string
  label: string
  restaurantId: string
  slug: string
  restaurantName: string
  branchId: string
  branchName: string
  currency: string
  openOrders: number
}

const TAG_RE = /^[a-hj-km-np-z2-9]{10}$/

export async function lookupTable(tag: string): Promise<TableInfo | null> {
  const code = tag.toLowerCase()
  if (!TAG_RE.test(code)) return null
  const { data, error } = await admin().rpc("order_table_lookup", { p_tag: code })
  if (error) throw new Error(`Failed to load table: ${error.message}`)
  if (!data || typeof data !== "object") return null
  const d = data as Record<string, unknown>
  return {
    tableId: String(d.table_id),
    label: String(d.label),
    restaurantId: String(d.restaurant_id),
    slug: String(d.slug),
    restaurantName: String(d.restaurant_name),
    branchId: String(d.branch_id),
    branchName: String(d.branch_name),
    currency: String(d.currency ?? "PKR"),
    openOrders: Number(d.open_orders ?? 0),
  }
}

/**
 * orders.place. Creates the guest's Mooko profile first if this browser has none (owner decision
 * 2026-12-17), so the paid order can earn a stamp. Double tap: the same client key gives the
 * same order.
 */
export async function placeOrder(input: {
  tag: string
  clientKey: string
  items: CartLine[]
  note: string | null
}): Promise<Result<{ orderId: string }>> {
  if (!(await rateLimit(`order:ip:${hashIdentifier(await getClientIp())}`, 30, 10 * 60))) {
    return { ok: false, error: ORDER_ERRORS.rate_limited! }
  }
  let customer = await getCurrentCustomer()
  if (!customer) {
    const created = await createCustomerProfile()
    if (!created.ok || !created.data) return { ok: false, error: created.ok ? UNAVAILABLE : created.error }
    customer = created.data
  }
  const { data, error } = await admin().rpc("order_place", {
    p_tag: input.tag.toLowerCase(),
    p_customer: customer.id,
    p_client_key: input.clientKey,
    p_items: input.items.map((l) => ({ menu_item_id: l.menuItemId, variant: l.variant, qty: l.qty, note: l.note })),
    p_note: (input.note?.trim() || null) as string,
  })
  if (error || !data) return error ? fail(error, "orders.place") : { ok: false, error: UNAVAILABLE }
  return { ok: true, data: { orderId: String((data as { order_id: string }).order_id) } }
}

export type GuestOrder = OrderView & { restaurantId: string; restaurantName: string; slug: string; tagCode: string; tableActive: boolean }

/** The order, if it belongs to the guest on this browser. */
export async function getMyOrder(orderId: string): Promise<GuestOrder | null> {
  const customer = await getCurrentCustomer()
  if (!customer) return null
  const { data, error } = await admin().rpc("order_for_customer", { p_order: orderId, p_customer: customer.id })
  if (error) throw new Error(`Failed to load order: ${error.message}`)
  if (!data || typeof data !== "object") return null
  const d = data as RawOrder & { restaurant_id: string; restaurant_name: string; slug: string; tag_code: string; table_active: boolean }
  return {
    ...toOrder(d),
    restaurantId: d.restaurant_id,
    restaurantName: d.restaurant_name,
    slug: d.slug,
    tagCode: d.tag_code,
    tableActive: d.table_active,
  }
}

export type Visit = { open: { id: string; ticket: number; status: OrderStatus } | null; past: string[] }

/**
 * The guest on this browser at one restaurant: the newest order still being made, and the dishes of
 * their paid orders, newest first ("Order again"). Empty when it can't be read: the menu opens anyway.
 */
export async function getMyVisit(restaurantId: string): Promise<Visit> {
  const customer = await getCurrentCustomer()
  if (!customer) return { open: null, past: [] }
  const { data, error } = await admin()
    .from("orders")
    .select("id, ticket, status, placed_at, order_items(menu_item_id)")
    .eq("customer_id", customer.id)
    .eq("restaurant_id", restaurantId)
    .order("placed_at", { ascending: false })
    .limit(20)
  if (error) {
    console.error("orders.myVisit", error.message)
    return { open: null, past: [] }
  }
  const now = new Date()
  const open = data.find((o) => OPEN_STATUSES.includes(o.status as OrderStatus) && !isOldOrder(o.placed_at, now))
  const past = data.filter((o) => o.status === "paid").flatMap((o) => o.order_items.map((i) => i.menu_item_id))
  return {
    open: open ? { id: open.id, ticket: open.ticket, status: open.status as OrderStatus } : null,
    past: [...new Set(past.filter((id): id is string => id !== null))].slice(0, 8),
  }
}

/** True when guests can order from at least one table here. */
export async function takesTableOrders(restaurantId: string): Promise<boolean> {
  const { data, error } = await admin()
    .from("order_tables")
    .select("id")
    .eq("restaurant_id", restaurantId)
    .eq("active", true)
    .limit(1)
  if (error) throw new Error(`Failed to load tables: ${error.message}`)
  return data.length > 0
}

export async function cancelMyOrder(orderId: string): Promise<Result> {
  const customer = await getCurrentCustomer()
  if (!customer) return { ok: false, error: ORDER_ERRORS.not_found! }
  const { error } = await admin().rpc("order_cancel_by_customer", { p_order: orderId, p_customer: customer.id })
  if (error) return fail(error, "orders.cancel")
  return { ok: true, message: "Order cancelled." }
}

// ---------------------------------------------------------------------------------------------
// Staff: orders.listLive, orders.advance, orders.void (RPCs re-check role, device and branch)
// ---------------------------------------------------------------------------------------------

export type LiveBoard = {
  branchId: string
  now: string
  canVoid: boolean
  lateAfterSeconds: number
  open: OrderView[]
  closed: OrderView[]
  today: { placed: number; paid: number; paidMinor: number }
}

/** A PIN session gets its device's branch (branchId ignored); owners and managers pass one. */
export async function getLiveOrders(restaurantId: string, branchId: string | null): Promise<Result<LiveBoard>> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc("order_live", { p_restaurant: restaurantId, p_branch: branchId as string })
  if (error || !data) return error ? fail(error, "orders.live") : { ok: false, error: UNAVAILABLE }
  const d = data as {
    branch_id: string
    now: string
    can_void: boolean
    late_after_seconds: number
    open: RawOrder[]
    closed: RawOrder[]
    today: { placed: number; paid: number; paid_minor: number }
  }
  return {
    ok: true,
    data: {
      branchId: d.branch_id,
      now: d.now,
      canVoid: d.can_void,
      lateAfterSeconds: d.late_after_seconds,
      open: d.open.map(toOrder),
      closed: d.closed.map(toOrder),
      today: { placed: Number(d.today.placed), paid: Number(d.today.paid), paidMinor: Number(d.today.paid_minor) },
    },
  }
}

const MOVE_MESSAGE: Partial<Record<OrderStatus, string>> = {
  preparing: "Accepted.",
  served: "Marked served.",
  paid: "Marked paid.",
  cancelled: "Order cancelled.",
}

export async function advanceOrder(orderId: string, to: OrderStatus, reason: string | null): Promise<Result> {
  const supabase = await createClient()
  const { error } = await supabase.rpc("order_advance", { p_order: orderId, p_to: to, p_reason: (reason?.trim() || null) as string })
  if (error) return fail(error, "orders.advance")
  return { ok: true, message: MOVE_MESSAGE[to] ?? "Saved." }
}

/** Cancels a branch's forgotten orders in one go. Served ones stay: only staff know whether they were paid. */
export async function cancelOldOrders(restaurantId: string, branchId: string | null): Promise<Result> {
  const board = await getLiveOrders(restaurantId, branchId)
  if (!board.ok) return board
  if (!board.data) return { ok: false, error: UNAVAILABLE }
  const now = new Date(board.data.now)
  const old = board.data.open.filter((o) => isOldOrder(o.placedAt, now) && canMove(o.status, "cancelled")).slice(0, 100)
  let failed = 0
  for (const o of old) if (!(await advanceOrder(o.id, "cancelled", "Left open")).ok) failed++
  const done = old.length - failed
  if (failed) return { ok: false, error: `${done} cancelled, ${failed} couldn't be. Please try again.` }
  return { ok: true, message: `${done} old ${done === 1 ? "order" : "orders"} cancelled.` }
}

/**
 * New orders nobody accepted yet, per branch the signed-in owner or manager may open (the tables RPC
 * checks the role and lists those branches). Forgotten orders don't count.
 */
export async function newOrderCounts(restaurantId: string): Promise<Record<string, number>> {
  const overview = await listTables(restaurantId)
  if (!overview?.branches.length) return {}
  const { data, error } = await admin()
    .from("orders")
    .select("branch_id")
    .eq("restaurant_id", restaurantId)
    .in("branch_id", overview.branches.map((b) => b.id))
    .eq("status", "new")
    .gte("placed_at", new Date(Date.now() - OLD_AFTER_MS).toISOString())
    .limit(500)
  if (error) throw new Error(`Failed to count new orders: ${error.message}`)
  const counts: Record<string, number> = {}
  for (const o of data) counts[o.branch_id] = (counts[o.branch_id] ?? 0) + 1
  return counts
}

export async function voidOrder(orderId: string, reason: string): Promise<Result> {
  const supabase = await createClient()
  const { error } = await supabase.rpc("order_void", { p_order: orderId, p_reason: reason.trim() })
  if (error) return fail(error, "orders.void")
  return { ok: true, message: "Order voided. Its stamp was taken back." }
}

// ---------------------------------------------------------------------------------------------
// Owners and managers: tables.list / create / printTags
// ---------------------------------------------------------------------------------------------

export type OrderTable = {
  id: string
  branchId: string
  label: string
  tagCode: string
  active: boolean
  hasOrders: boolean
  openOrders: number
}

export type TablesOverview = {
  used: number
  limit: number | null
  branches: { id: string; name: string }[]
  tables: OrderTable[]
}

export async function listTables(restaurantId: string): Promise<TablesOverview | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc("order_tables_list", { p_restaurant: restaurantId })
  if (error) {
    if (error.message === "not_authorized") return null
    throw new Error(`Failed to load tables: ${error.message}`)
  }
  const d = data as {
    used: number
    limit: number | null
    branches: { id: string; name: string }[]
    tables: { id: string; branch_id: string; label: string; tag_code: string; active: boolean; has_orders: boolean; open_orders: number }[]
  }
  return {
    used: Number(d.used),
    limit: d.limit === null ? null : Number(d.limit),
    branches: d.branches,
    tables: d.tables.map((t) => ({
      id: t.id,
      branchId: t.branch_id,
      label: t.label,
      tagCode: t.tag_code,
      active: t.active,
      hasOrders: t.has_orders,
      openOrders: Number(t.open_orders),
    })),
  }
}

export async function createTable(input: { restaurantId: string; branchId: string; label: string }): Promise<Result> {
  const supabase = await createClient()
  const { error } = await supabase.rpc("order_table_create", {
    p_restaurant: input.restaurantId,
    p_branch: input.branchId,
    p_label: input.label.trim(),
    p_tag: generateCode(),
  })
  if (error) return fail(error, "orders.tables.create")
  return { ok: true, message: "Table added." }
}

export async function updateTable(input: {
  tableId: string
  label?: string
  active?: boolean
  newTag?: boolean
}): Promise<Result> {
  const supabase = await createClient()
  const { error } = await supabase.rpc("order_table_update", {
    p_table: input.tableId,
    p_label: (input.label?.trim() || null) as string,
    p_active: (input.active ?? null) as boolean,
    p_new_tag: (input.newTag ? generateCode() : null) as string,
  })
  if (error) return fail(error, "orders.tables.update")
  if (input.newTag) return { ok: true, message: "New tag made. Print it: the old sticker no longer works." }
  if (input.active !== undefined) return { ok: true, message: input.active ? "Table switched on." : "Table switched off." }
  return { ok: true, message: "Table renamed." }
}

export async function deleteTable(tableId: string): Promise<Result> {
  const supabase = await createClient()
  const { error } = await supabase.rpc("order_table_delete", { p_table: tableId })
  if (error) return fail(error, "orders.tables.delete")
  return { ok: true, message: "Table deleted." }
}

// ---------------------------------------------------------------------------------------------
// Read API for other engines (service role)
// ---------------------------------------------------------------------------------------------

export type OrderSummary = {
  orderId: string
  ticket: number
  status: OrderStatus
  table: string
  totalMinor: number
  currency: string
  itemCount: number
  restaurantId: string
  restaurantName: string
  branchId: string
  timeZone: string
}

export async function getOrderSummary(orderId: string): Promise<OrderSummary | null> {
  const { data, error } = await admin().rpc("order_summary", { p_order: orderId })
  if (error) throw new Error(`Failed to load order summary: ${error.message}`)
  if (!data || typeof data !== "object") return null
  const d = data as Record<string, unknown>
  return {
    orderId: String(d.order_id),
    ticket: Number(d.ticket),
    status: d.status as OrderStatus,
    table: String(d.table),
    totalMinor: Number(d.total_minor),
    currency: String(d.currency),
    itemCount: Number(d.item_count),
    restaurantId: String(d.restaurant_id),
    restaurantName: String(d.restaurant_name),
    branchId: String(d.branch_id),
    timeZone: String(d.time_zone),
  }
}

// ---------------------------------------------------------------------------------------------
// Event handlers (idempotent; no-ops while V2_ORDERS is off)
// ---------------------------------------------------------------------------------------------

function idOf(value: unknown): string {
  if (typeof value !== "string" || !/^[0-9a-f-]{36}$/i.test(value)) throw new Error("Event payload is missing an id")
  return value
}

export function registerOrderHandlers(subscribe: (type: string, handler: string, fn: EventHandler) => void): void {
  subscribe("customer.merged", "order.onCustomerMerged", async (e: DeliveredEvent) => {
    if (!isOrdersEnabled()) return
    const { error } = await admin().rpc("order_on_customer_merged", {
      p_from: idOf(e.payload.from_customer_id),
      p_into: idOf(e.payload.into_customer_id),
    })
    if (error) throw new Error(`order_on_customer_merged failed: ${error.message}`)
  })
}
