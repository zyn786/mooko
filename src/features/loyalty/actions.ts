"use server"

import { refresh } from "next/cache"
import { requireUser } from "@/features/auth/session"
import { getPublicRestaurant } from "@/features/public-page/queries"
import { invalidatePublicRestaurant } from "@/features/public-page/invalidate"
import { getMyRestaurants } from "@/features/restaurants/queries"
import { type ActionResult, zodFieldErrors } from "@/lib/action-result"
import { createCustomerProfile, getCurrentCustomer, getStaffSession } from "@/lib/engines/identity"
import {
  addStamp,
  getCardView,
  isLoyaltyEnabled,
  issueCounterCode,
  joinCard,
  openCard,
  redeemReward,
  saveProgram,
  type CounterCard,
  type CounterCode,
  type Result,
} from "@/lib/engines/loyalty"
import { toCardSnapshot, type CardSnapshot } from "./card-snapshot"
import {
  counterOpenSchema,
  counterRedeemSchema,
  counterStampSchema,
  perkSchema,
  restaurantSlugSchema,
  stampCardSchema,
} from "./schemas"

/*
 * Loyalty actions (V2, M5). Every RPC re-checks the caller again: owners/managers by role, counter
 * staff by their live PIN session and registered device, guests by their customer cookie.
 */

const OFF: ActionResult = { ok: false, error: "This feature isn't available." }
const DENIED: ActionResult = { ok: false, error: "You don't have permission to do that." }

function toAction<T>(result: Result<T>): ActionResult<T> {
  if (result.ok) return { ok: true, data: result.data, message: result.message }
  return { ok: false, error: result.error, fieldErrors: result.field ? { [result.field]: result.error } : undefined }
}

function invalid(issues: { path: PropertyKey[]; message: string }[]): ActionResult<never> {
  const fieldErrors = zodFieldErrors(issues)
  return { ok: false, error: Object.values(fieldErrors)[0] ?? "Check the form.", fieldErrors }
}

/** Owner or manager of the restaurant; returns its slug for cache invalidation. */
async function requireManagerOf(restaurantId: string) {
  const user = await requireUser()
  const m = (await getMyRestaurants(user.id)).find((x) => x.restaurant.id === restaurantId)
  return m && (m.role === "owner" || m.role === "manager") ? m.restaurant.slug : null
}

// --- Owners and managers: programs ---------------------------------------------------------------

export async function saveStampCardAction(input: unknown): Promise<ActionResult> {
  if (!isLoyaltyEnabled()) return OFF
  const parsed = stampCardSchema.safeParse(input)
  if (!parsed.success) return invalid(parsed.error.issues)
  const slug = await requireManagerOf(parsed.data.restaurantId)
  if (!slug) return DENIED
  const d = parsed.data
  const result = await saveProgram({
    ...d,
    kind: "stamp_card",
    itemLabel: d.template === "buy_x" ? d.itemLabel : null,
  })
  if (result.ok) {
    invalidatePublicRestaurant(d.restaurantId, [slug])
    refresh()
  }
  return toAction(result)
}

export async function savePerkAction(input: unknown): Promise<ActionResult> {
  if (!isLoyaltyEnabled()) return OFF
  const parsed = perkSchema.safeParse(input)
  if (!parsed.success) return invalid(parsed.error.issues)
  const slug = await requireManagerOf(parsed.data.restaurantId)
  if (!slug) return DENIED
  const d = parsed.data
  const result = await saveProgram({
    ...d,
    template: null,
    stampsRequired: null,
    itemLabel: null,
    cooldownHours: 0,
    dailyCap: 1,
    stampExpiryDays: null,
    branchIds: [],
  })
  if (result.ok) {
    invalidatePublicRestaurant(d.restaurantId, [slug])
    refresh()
  }
  return toAction(result)
}

// --- Counter (PIN session) and dashboard (owners/managers, branch chosen) ------------------------

/** No branch = the counter: needs a live PIN session on a registered device. With a branch: an owner or manager. */
async function counterAllowed(branchId: string | null): Promise<boolean> {
  if (branchId === null) return (await getStaffSession()).ok
  const user = await requireUser()
  return (await getMyRestaurants(user.id)).some((m) => m.role === "owner" || m.role === "manager")
}

export async function counterOpenAction(input: unknown): Promise<ActionResult<CounterCard>> {
  if (!isLoyaltyEnabled()) return OFF
  const parsed = counterOpenSchema.safeParse(input)
  if (!parsed.success) return invalid(parsed.error.issues)
  if (!(await counterAllowed(parsed.data.branchId))) return DENIED
  return toAction(await openCard(parsed.data))
}

export async function counterStampAction(input: unknown): Promise<ActionResult<{ stamps: number; rewardsIssued: number }>> {
  if (!isLoyaltyEnabled()) return OFF
  const parsed = counterStampSchema.safeParse(input)
  if (!parsed.success) return invalid(parsed.error.issues)
  if (!(await counterAllowed(parsed.data.branchId))) return DENIED
  return toAction(await addStamp(parsed.data))
}

export async function counterRedeemAction(input: unknown): Promise<ActionResult> {
  if (!isLoyaltyEnabled()) return OFF
  const parsed = counterRedeemSchema.safeParse(input)
  if (!parsed.success) return invalid(parsed.error.issues)
  if (!(await counterAllowed(parsed.data.branchId))) return DENIED
  return toAction(await redeemReward(parsed.data))
}

// --- Guests --------------------------------------------------------------------------------------

async function activeRestaurantId(slug: string): Promise<string | null> {
  const state = await getPublicRestaurant(slug)
  return state.kind === "active" ? state.restaurant.id : null
}

/** Joining is the opt-in: it creates the guest's profile (and cookie) if there is none yet. */
export async function joinLoyaltyAction(input: unknown): Promise<ActionResult> {
  if (!isLoyaltyEnabled()) return OFF
  const parsed = restaurantSlugSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Not found." }
  const restaurantId = await activeRestaurantId(parsed.data.slug)
  if (!restaurantId) return { ok: false, error: "This restaurant isn't available." }
  let customer = await getCurrentCustomer()
  if (!customer) {
    const created = await createCustomerProfile()
    if (!created.ok || !created.data) return { ok: false, error: created.ok ? "Please try again." : created.error }
    customer = created.data
  }
  const result = await joinCard(customer.id, restaurantId)
  if (result.ok) refresh()
  return toAction(result)
}

export async function counterCodeAction(input: unknown): Promise<ActionResult<CounterCode>> {
  if (!isLoyaltyEnabled()) return OFF
  const parsed = restaurantSlugSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Not found." }
  const [restaurantId, customer] = await Promise.all([activeRestaurantId(parsed.data.slug), getCurrentCustomer()])
  if (!restaurantId || !customer) return { ok: false, error: "Open your card again." }
  return toAction(await issueCounterCode(customer.id, restaurantId))
}

/** Read only: the counts the guest's open card page polls to notice a new stamp. */
export async function cardSnapshotAction(input: unknown): Promise<ActionResult<CardSnapshot>> {
  if (!isLoyaltyEnabled()) return { ok: false, error: "This feature isn't available." }
  const parsed = restaurantSlugSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Not found." }
  const [restaurantId, customer] = await Promise.all([activeRestaurantId(parsed.data.slug), getCurrentCustomer()])
  if (!restaurantId || !customer) return { ok: false, error: "Open your card again." }
  const snapshot = toCardSnapshot(await getCardView(customer.id, restaurantId))
  return snapshot ? { ok: true, data: snapshot } : { ok: false, error: "Open your card again." }
}
