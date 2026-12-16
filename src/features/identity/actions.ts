"use server"

import { refresh } from "next/cache"
import { redirect } from "next/navigation"
import { appUrl } from "@/config/env"
import { writePendingLogin } from "@/features/auth/pending"
import { requireUser } from "@/features/auth/session"
import { invalidatePublicRestaurant } from "@/features/public-page/invalidate"
import { getMyRestaurants } from "@/features/restaurants/queries"
import { type ActionResult } from "@/lib/action-result"
import {
  addCounterStaff,
  endShift,
  getStaffSession,
  isHiddenStaffEmail,
  isIdentityEnabled,
  pinSignIn,
  registerThisDevice,
  removeCounterStaff,
  revokeDevice,
  setCounterAvailability,
  setCounterStaffPin,
  unlockCounterStaff,
  type PinSignInResult,
  type Result,
} from "@/lib/engines/identity"
import { safeNextPath } from "@/lib/navigation"
import { rateLimit } from "@/lib/security/rate-limit"
import { hashIdentifier } from "@/lib/security/request"
import { createClient } from "@/lib/supabase/server"
import {
  addCounterStaffSchema,
  confirmIdentitySchema,
  counterAvailabilitySchema,
  counterMemberSchema,
  deviceSchema,
  pinSignInSchema,
  registerDeviceSchema,
  setCounterPinSchema,
} from "./schemas"

const OFF: ActionResult = { ok: false, error: "This feature isn't available." }
const DENIED: ActionResult = { ok: false, error: "You don't have permission to do that." }

function toAction(result: Result): ActionResult {
  if (result.ok) return { ok: true, message: result.message }
  return { ok: false, error: result.error, fieldErrors: result.field ? { [result.field]: result.error } : undefined }
}

/** Owner or manager of the restaurant (re-checked again inside every RPC). */
async function requireManagerOf(restaurantId: string) {
  const user = await requireUser()
  const membership = (await getMyRestaurants(user.id)).find((m) => m.restaurant.id === restaurantId)
  return membership && (membership.role === "owner" || membership.role === "manager") ? user : null
}

/** Any owner/manager membership; the RPC checks the specific restaurant. */
async function requireAnyManager() {
  const user = await requireUser()
  const memberships = await getMyRestaurants(user.id)
  return memberships.some((m) => m.role === "owner" || m.role === "manager") ? user : null
}

// --- Counter staff (Team page) -----------------------------------------------------------------

export async function addCounterStaffAction(input: unknown): Promise<ActionResult> {
  if (!isIdentityEnabled()) return OFF
  const parsed = addCounterStaffSchema.safeParse(input)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    return { ok: false, error: issue?.message ?? "Check the form.", fieldErrors: issue ? { [String(issue.path[0])]: issue.message } : undefined }
  }
  const user = await requireManagerOf(parsed.data.restaurantId)
  if (!user) return DENIED
  const result = await addCounterStaff({ actorId: user.id, ...parsed.data })
  if (result.ok) refresh()
  return toAction(result)
}

export async function setCounterPinAction(input: unknown): Promise<ActionResult> {
  if (!isIdentityEnabled()) return OFF
  const parsed = setCounterPinSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Enter 4 digits.", fieldErrors: { pin: "Enter 4 digits." } }
  if (!(await requireAnyManager())) return DENIED
  const result = await setCounterStaffPin(parsed.data)
  if (result.ok) refresh()
  return toAction(result)
}

export async function unlockCounterStaffAction(input: unknown): Promise<ActionResult> {
  if (!isIdentityEnabled()) return OFF
  const parsed = counterMemberSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  if (!(await requireAnyManager())) return DENIED
  const result = await unlockCounterStaff(parsed.data.memberId)
  if (result.ok) refresh()
  return toAction(result)
}

export async function removeCounterStaffAction(input: unknown): Promise<ActionResult> {
  if (!isIdentityEnabled()) return OFF
  const parsed = counterMemberSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  if (!(await requireAnyManager())) return DENIED
  const result = await removeCounterStaff(parsed.data.memberId)
  if (result.ok) refresh()
  return toAction(result)
}

// --- Devices (Settings → Devices) --------------------------------------------------------------

export async function registerDeviceAction(input: unknown): Promise<ActionResult> {
  if (!isIdentityEnabled()) return OFF
  const parsed = registerDeviceSchema.safeParse(input)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    return { ok: false, error: issue?.message ?? "Check the form.", fieldErrors: issue ? { [String(issue.path[0])]: issue.message } : undefined }
  }
  if (!(await requireManagerOf(parsed.data.restaurantId))) return DENIED
  const result = await registerThisDevice(parsed.data)
  if (result.ok) refresh()
  return toAction(result)
}

export async function revokeDeviceAction(input: unknown): Promise<ActionResult> {
  if (!isIdentityEnabled()) return OFF
  const parsed = deviceSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  if (!(await requireAnyManager())) return DENIED
  const result = await revokeDevice(parsed.data.deviceId)
  if (result.ok) refresh()
  return toAction(result)
}

/**
 * "Confirm it's you": emails the signed-in owner/manager a fresh sign-in code and returns them
 * to `next` after it is entered (same flow as /login). A fresh sign-in resets the recent-auth clock.
 */
export async function confirmIdentityAction(input: unknown): Promise<ActionResult> {
  if (!isIdentityEnabled()) return OFF
  const parsed = confirmIdentitySchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  const user = await requireUser()
  if (!user.email || isHiddenStaffEmail(user.email)) return DENIED
  const next = safeNextPath(parsed.data.next)
  if (!(await rateLimit(`otp:email:${hashIdentifier(user.email)}`, 5, 15 * 60))) {
    return { ok: false, error: "Too many codes sent. Please wait a few minutes." }
  }
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithOtp({
    email: user.email,
    options: { shouldCreateUser: false, emailRedirectTo: `${appUrl}/auth/callback?next=${encodeURIComponent(next)}` },
  })
  if (error) {
    if (error.status === 429) return { ok: false, error: "Too many emails sent. Please wait a minute and try again." }
    console.error("[identity] reauth code failed", error.code, error.message)
    return { ok: false, error: "We couldn't send the code right now. Please try again." }
  }
  await writePendingLogin({ email: user.email, next })
  redirect("/auth/verify")
}

// --- Counter device (/staff) -------------------------------------------------------------------

export async function pinSignInAction(input: unknown): Promise<PinSignInResult> {
  if (!isIdentityEnabled()) return { status: "unavailable" }
  const parsed = pinSignInSchema.safeParse(input)
  if (!parsed.success) return { status: "wrong", attemptsLeft: 0 }
  const result = await pinSignIn(parsed.data.memberId, parsed.data.pin)
  if (result.status === "ok") refresh()
  return result
}

export async function endShiftAction(): Promise<ActionResult> {
  if (!isIdentityEnabled()) return OFF
  await endShift()
  refresh()
  return { ok: true, message: "Shift ended. See you next time." }
}

export async function setCounterAvailabilityAction(input: unknown): Promise<ActionResult> {
  if (!isIdentityEnabled()) return OFF
  const parsed = counterAvailabilitySchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  // Re-checks the live, device-bound counter session (and touches its idle timer).
  const session = await getStaffSession()
  if (!session.ok) return { ok: false, error: "Your shift has ended. Sign in again with your PIN." }
  const result = await setCounterAvailability(parsed.data.itemId, parsed.data.isAvailable)
  if (!result.ok) return toAction(result)
  invalidatePublicRestaurant(session.restaurantId, [result.data?.slug])
  return { ok: true, message: result.message }
}
