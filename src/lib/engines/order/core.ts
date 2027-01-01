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

/** An edited line keeps its place; if it now equals another line, the two become one. */
export function replaceLine(cart: CartLine[], index: number, line: CartLine): CartLine[] {
  const rest = setQty(cart, index, 0)
  const merged = addToCart(rest, line)
  if (merged.length === rest.length) return merged
  return [...merged.slice(0, index), merged.at(-1)!, ...merged.slice(index, -1)]
}

/** The option added without asking: the cheapest, because that is the price on the card. */
export function defaultVariant(item: { variants: { label: string; priceMinor: number }[] }): string | null {
  return item.variants.reduce<{ label: string; priceMinor: number } | null>(
    (low, v) => (low && low.priceMinor <= v.priceMinor ? low : v),
    null,
  )?.label ?? null
}

/** A bag left from an earlier visit is dropped. */
export const BAG_KEEP_MS = 3 * 60 * 60 * 1000

export function stringifyBag(lines: CartLine[], now: number): string {
  return JSON.stringify({ at: now, lines })
}

/** The bag kept in this browser; anything malformed or too old reads as empty. */
export function parseBag(raw: string, now: number): CartLine[] {
  try {
    const v = JSON.parse(raw) as { at?: unknown; lines?: unknown } | null
    if (!v || typeof v.at !== "number" || now - v.at > BAG_KEEP_MS || !Array.isArray(v.lines)) return []
    return v.lines.filter(
      (l): l is CartLine =>
        typeof l === "object" && l !== null && typeof l.menuItemId === "string" && Number.isInteger(l.qty) && l.qty > 0,
    )
  } catch {
    return []
  }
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

/** An open order this old was forgotten, not waiting: long enough that a café open past midnight keeps its live orders. */
export const OLD_AFTER_MS = 12 * 60 * 60 * 1000

export function isOldOrder(placedAt: string, now: Date): boolean {
  return now.getTime() - new Date(placedAt).getTime() > OLD_AFTER_MS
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

/** What Mooko tells the guest on the status page. */
export const GUEST_STATUS: Record<OrderStatus, string> = {
  new: "I’ve passed it to the staff",
  preparing: "It’s being made right now",
  served: "It’s on its way to you. Enjoy!",
  paid: "All paid. Thank you!",
  cancelled: "This order was cancelled",
  voided: "Cancelled after payment. Please ask the staff",
}
