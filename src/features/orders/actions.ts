"use server"

import { refresh } from "next/cache"
import { getSessionUser } from "@/features/auth/session"
import { getMyRestaurants } from "@/features/restaurants/queries"
import { type ActionResult, zodFieldErrors } from "@/lib/action-result"
import { getCounterDeviceId, getStaffSession } from "@/lib/engines/identity"
import { addCounterPushDevice, getPushPublicKey, removeCounterPushDevice } from "@/lib/engines/notification"
import {
  advanceOrder,
  cancelMyOrder,
  cancelOldOrders,
  createTable,
  deleteTable,
  getLiveOrders,
  getMyOrder,
  isOrdersEnabled,
  newOrderCounts,
  placeOrder,
  updateTable,
  voidOrder,
  type GuestOrder,
  type LiveBoard,
} from "@/lib/engines/order"
import { rateLimit } from "@/lib/security/rate-limit"
import {
  advanceOrderSchema,
  counterAlertsSchema,
  createTableSchema,
  deleteTableSchema,
  liveOrdersSchema,
  newOrderCountSchema,
  orderIdSchema,
  placeOrderSchema,
  updateTableSchema,
  voidOrderSchema,
} from "./schemas"

/*
 * Table orders (V2, M8). Guests act through their customer cookie (created on the first order);
 * staff through their session: every RPC checks the role, the PIN session's device and the
 * branch again.
 */

const OFF = { ok: false as const, error: "Ordering isn't available." }
const INVALID = { ok: false as const, error: "Something went wrong. Please try again." }
const SIGNED_OUT = { ok: false as const, error: "Your session ended. Sign in again." }

// --- Guests --------------------------------------------------------------------------------------

export async function placeOrderAction(input: unknown): Promise<ActionResult<{ orderId: string }>> {
  if (!isOrdersEnabled()) return OFF
  const parsed = placeOrderSchema.safeParse(input)
  if (!parsed.success) return INVALID
  const { tag, clientKey, note, items } = parsed.data
  return placeOrder({ tag, clientKey, note, items: items.map((i) => ({ ...i, note: i.note || null })) })
}

/** The status page polls this every few seconds. */
export async function myOrderAction(input: unknown): Promise<ActionResult<GuestOrder>> {
  if (!isOrdersEnabled()) return OFF
  const parsed = orderIdSchema.safeParse(input)
  if (!parsed.success) return INVALID
  const order = await getMyOrder(parsed.data.orderId)
  return order ? { ok: true, data: order } : { ok: false, error: "We couldn't find that order on this device." }
}

export async function cancelMyOrderAction(input: unknown): Promise<ActionResult> {
  if (!isOrdersEnabled()) return OFF
  const parsed = orderIdSchema.safeParse(input)
  if (!parsed.success) return INVALID
  return cancelMyOrder(parsed.data.orderId)
}

// --- Staff (counter PIN session, owners, managers) --------------------------------------------------

/** The live board polls this every few seconds. */
export async function liveOrdersAction(input: unknown): Promise<ActionResult<LiveBoard>> {
  if (!isOrdersEnabled()) return OFF
  const parsed = liveOrdersSchema.safeParse(input)
  if (!parsed.success) return INVALID
  if (!(await getSessionUser())) return SIGNED_OUT
  return getLiveOrders(parsed.data.restaurantId, parsed.data.branchId)
}

export async function advanceOrderAction(input: unknown): Promise<ActionResult> {
  if (!isOrdersEnabled()) return OFF
  const parsed = advanceOrderSchema.safeParse(input)
  if (!parsed.success) return INVALID
  if (!(await getSessionUser())) return SIGNED_OUT
  return advanceOrder(parsed.data.orderId, parsed.data.to, parsed.data.reason || null)
}

/** Clears the branch's forgotten orders (older than 12 hours and never served). */
export async function cancelOldOrdersAction(input: unknown): Promise<ActionResult> {
  if (!isOrdersEnabled()) return OFF
  const parsed = liveOrdersSchema.safeParse(input)
  if (!parsed.success) return INVALID
  if (!(await getSessionUser())) return SIGNED_OUT
  return cancelOldOrders(parsed.data.restaurantId, parsed.data.branchId)
}

/** The Orders badge asks for this every few seconds: new orders in all branches the user may open. */
export async function newOrderCountAction(input: unknown): Promise<ActionResult<number>> {
  if (!isOrdersEnabled()) return OFF
  const parsed = newOrderCountSchema.safeParse(input)
  if (!parsed.success) return INVALID
  if (!(await getSessionUser())) return SIGNED_OUT
  const counts = await newOrderCounts(parsed.data.restaurantId)
  return { ok: true, data: Object.values(counts).reduce((sum, n) => sum + n, 0) }
}

export async function voidOrderAction(input: unknown): Promise<ActionResult> {
  if (!isOrdersEnabled()) return OFF
  const parsed = voidOrderSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Give a reason (3 to 140 characters)." }
  if (!(await getSessionUser())) return SIGNED_OUT
  return voidOrder(parsed.data.orderId, parsed.data.reason)
}

/** Order alerts on this counter device (needs a live PIN session on a registered device). */
export async function enableCounterAlertsAction(input: unknown): Promise<ActionResult> {
  if (!isOrdersEnabled() || !getPushPublicKey()) return OFF
  const parsed = counterAlertsSchema.safeParse(input)
  if (!parsed.success) return INVALID
  const session = await getStaffSession()
  const deviceId = session.ok ? await getCounterDeviceId() : null
  if (!deviceId) return SIGNED_OUT
  if (!(await rateLimit(`push:device:${deviceId}`, 20, 60 * 60))) {
    return { ok: false, error: "Too many tries. Please wait a little and try again." }
  }
  const { endpoint, keys, platform } = parsed.data
  try {
    await addCounterPushDevice(deviceId, { endpoint, p256dh: keys.p256dh, auth: keys.auth, platform })
  } catch {
    return { ok: false, error: "We couldn't turn on alerts. Please try again." }
  }
  refresh()
  return { ok: true, message: "New order alerts are on for this device." }
}

export async function disableCounterAlertsAction(): Promise<ActionResult> {
  if (!isOrdersEnabled()) return OFF
  const session = await getStaffSession()
  const deviceId = session.ok ? await getCounterDeviceId() : null
  if (!deviceId) return SIGNED_OUT
  try {
    await removeCounterPushDevice(deviceId)
  } catch {
    return { ok: false, error: "We couldn't turn off alerts. Please try again." }
  }
  refresh()
  return { ok: true, message: "Alerts are off on this device." }
}

// --- Tables (owners and managers) ------------------------------------------------------------------

async function canManageTables(restaurantId: string): Promise<boolean> {
  const user = await getSessionUser()
  if (!user) return false
  const m = (await getMyRestaurants(user.id)).find((x) => x.restaurant.id === restaurantId)
  return m?.role === "owner" || m?.role === "manager"
}

const NOT_ALLOWED = { ok: false as const, error: "Only owners and managers manage tables." }

export async function createTableAction(input: unknown): Promise<ActionResult> {
  if (!isOrdersEnabled()) return OFF
  const parsed = createTableSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Check the table name.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  if (!(await canManageTables(parsed.data.restaurantId))) return NOT_ALLOWED
  const result = await createTable(parsed.data)
  if (result.ok) refresh()
  return result
}

export async function updateTableAction(input: unknown): Promise<ActionResult> {
  if (!isOrdersEnabled()) return OFF
  const parsed = updateTableSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Check the table name.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  if (!(await canManageTables(parsed.data.restaurantId))) return NOT_ALLOWED
  const { tableId, label, active, newTag } = parsed.data
  const result = await updateTable({ tableId, label, active, newTag })
  if (result.ok) refresh()
  return result
}

export async function deleteTableAction(input: unknown): Promise<ActionResult> {
  if (!isOrdersEnabled()) return OFF
  const parsed = deleteTableSchema.safeParse(input)
  if (!parsed.success) return INVALID
  if (!(await canManageTables(parsed.data.restaurantId))) return NOT_ALLOWED
  const result = await deleteTable(parsed.data.tableId)
  if (result.ok) refresh()
  return result
}
