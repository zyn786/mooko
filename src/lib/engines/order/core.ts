/**
 * Order engine rules that need no database (docs/v2/M8-orders.md). Shared by the engine, the
 * guest cart and the staff boards, so the UI never offers a move the RPC would refuse.
 */

export const ORDER_STATUSES = ["new", "preparing", "served", "paid", "cancelled", "voided"] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]
export const OPEN_STATUSES: readonly OrderStatus[] = ["new", "preparing", "served"]

/** Staff moves (the spec's state table). Paid → voided is separate: owners and managers only. */
export const STAFF_MOVES: Record<OrderStatus, OrderStatus[]> = {
  new: ["preparing", "cancelled"],
  preparing: ["served", "cancelled"],
  served: ["paid"],
  paid: [],
  cancelled: [],
  voided: [],
}

export function canMove(from: OrderStatus, to: OrderStatus): boolean {
  return STAFF_MOVES[from].includes(to)
}

export const MAX_LINES = 20
export const MAX_QTY = 20
export const NOTE_MAX = 140
/** A new order not accepted within this time is highlighted on the boards (spec default). */
export const LATE_AFTER_SECONDS = 120
/** Boards and the guest status page check this often (owner answer 2026-12-17). */
export const POLL_MS = 5000

export type CartLine = { menuItemId: string; variant: string | null; qty: number; note: string | null }

/** Same item and option = one line; quantities add up (capped). Order of first add is kept. */
export function addToCart(cart: CartLine[], line: CartLine): CartLine[] {
  const note = line.note?.trim() || null
  const i = cart.findIndex((l) => l.menuItemId === line.menuItemId && l.variant === line.variant && l.note === note)
  if (i >= 0) {
    return cart.map((l, j) => (j === i ? { ...l, qty: Math.min(MAX_QTY, l.qty + line.qty) } : l))
  }
  if (cart.length >= MAX_LINES) return cart
  return [...cart, { ...line, note, qty: Math.min(MAX_QTY, Math.max(1, line.qty)) }]
}

export function setQty(cart: CartLine[], index: number, qty: number): CartLine[] {
  if (qty <= 0) return cart.filter((_, i) => i !== index)
  return cart.map((l, i) => (i === index ? { ...l, qty: Math.min(MAX_QTY, qty) } : l))
}

/** Unit price for a menu item and chosen option, or null when the option doesn't exist. */
export function unitPrice(
  item: { priceMinor: number; variants: { label: string; priceMinor: number }[] },
  variant: string | null,
): number | null {
  if (item.variants.length) return item.variants.find((v) => v.label === variant)?.priceMinor ?? null
  return variant ? null : item.priceMinor
}

/** Whole seconds an order has waited in New, for the "late" highlight. */
export function waitedSeconds(placedAt: string, now: Date): number {
  return Math.max(0, Math.floor((now.getTime() - new Date(placedAt).getTime()) / 1000))
}

/** How long an order has waited, as staff read it at a glance: "Just now", "5 min", "1 h 05 min". */
export function waitLabel(seconds: number): string {
  if (seconds < 60) return "Just now"
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} min`
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")} min`
}

export const STATUS_LABEL: Record<OrderStatus, string> = {
  new: "Sent",
  preparing: "Preparing",
  served: "Served",
  paid: "Paid",
  cancelled: "Cancelled",
  voided: "Voided",
}

/** What the guest reads on the status page. */
export const GUEST_STATUS: Record<OrderStatus, string> = {
  new: "Waiting for the staff to accept your order.",
  preparing: "Your order is being prepared.",
  served: "Your order is on its way. Pay at the counter when you're done.",
  paid: "Paid. Thank you!",
  cancelled: "This order was cancelled.",
  voided: "This order was cancelled after payment. Please ask the staff.",
}
