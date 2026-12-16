import "server-only"
import { randomUUID } from "node:crypto"
import { cookies } from "next/headers"
import { isV2Enabled } from "@/config/flags"
import { optionalServerEnv } from "@/config/server-env"
import { friendlyDbError } from "@/lib/errors"
import { rateLimit } from "@/lib/security/rate-limit"
import { createAdminClient } from "@/lib/supabase/admin"
import { sessionCookieOptions } from "@/lib/supabase/options"
import { createClient } from "@/lib/supabase/server"
import { hiddenStaffEmail, isHiddenStaffEmail, isRecentAuth } from "./auth"
import {
  DEVICE_COOKIE,
  DEVICE_COOKIE_MAX_AGE,
  formatDeviceCookie,
  hashDeviceSecret,
  newDeviceSecret,
  parseDeviceCookie,
} from "./device"
import { pinHmac, pinProblem } from "./pin"

/**
 * Identity engine (V2, M3 + M4; docs/v2/M3-identity-plan.md, M4-customers-plan.md). Owns devices, staff_pins,
 * staff_sessions, role_permissions and the counter-staff columns of restaurant_members.
 * Every database change goes through SECURITY DEFINER RPCs that re-check the caller.
 */

export { isHiddenStaffEmail, RECENT_AUTH_SECONDS } from "./auth"
export { pinProblem, PIN_RE } from "./pin"

// Read API for other engines (M6 notifications).
export {
  customerHasConsent,
  getBroadcastContact,
  getMarketingAudience,
  getOwnerContacts,
  getPinLockDetails,
  revokeMarketingConsent,
  type MarketingContact,
  type OwnerContacts,
  type PinLockDetails,
} from "./contacts"

// Customers (M4).
export {
  completeVerificationFromInbound,
  createCustomerProfile,
  deleteCustomerProfile,
  getCurrentCustomer,
  getVerificationStatus,
  handleWhatsAppWebhook,
  isCustomersEnabled,
  isWhatsAppConfigured,
  recordVisit,
  registerIdentityHandlers,
  setRestaurantConsent,
  startWhatsappVerification,
  updateCustomerProfile,
  verifyWhatsAppSubscription,
  type CustomerProfile,
  type ProfileInput,
  type VerificationStart,
  type VerificationStatus,
} from "./customers-server"
export { formatWhatsapp, STAGE_ORDER, type CustomerStage } from "./customer"

export type Result<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; error: string; field?: string }

export function isIdentityEnabled(): boolean {
  return isV2Enabled("IDENTITY")
}

const MESSAGES: Record<string, { error: string; field?: string }> = {
  recent_auth_required: { error: "For your security, confirm it's you first (we'll email you a code)." },
  pin_in_use: { error: "Someone else here already uses that PIN. Choose another.", field: "pin" },
  invalid_pin: { error: "Enter 4 digits.", field: "pin" },
  invalid_name: { error: "Enter a name of 1 to 40 characters.", field: "name" },
  invalid_label: { error: "Enter a name of 1 to 40 characters.", field: "label" },
  invalid_branch: { error: "Choose a branch of this restaurant.", field: "branch" },
  invalid_staff_user: { error: "Couldn't add this person. Try again." },
  not_found: { error: "Not found. It may have been removed already." },
}

function rpcError(error: { code?: string; message?: string; details?: string | null; hint?: string | null }, context: string) {
  const known = MESSAGES[error.message ?? ""]
  if (known) return { ok: false as const, ...known }
  return { ok: false as const, error: friendlyDbError(error, context) }
}

function pepper(): string | null {
  const value = optionalServerEnv("STAFF_PIN_PEPPER")
  return value && value.length >= 32 ? value : null
}

const NOT_SET_UP = "Counter staff aren't set up on this server yet."

// ---------------------------------------------------------------------------------------------
// Owners and managers
// ---------------------------------------------------------------------------------------------

/** Signed in within the last 15 minutes (newest `amr` timestamp in the JWT). */
export async function hasRecentAuth(): Promise<boolean> {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  return isRecentAuth(data?.claims, Math.floor(Date.now() / 1000))
}

/** Permissions of the signed-in user in a restaurant (`role_permissions`), e.g. "staff.manage". */
export async function myPermissions(restaurantId: string): Promise<string[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc("my_permissions", { p_restaurant: restaurantId })
  if (error) throw new Error(`Failed to load permissions: ${error.message}`)
  return data ?? []
}

export type CounterStaffMember = {
  memberId: string
  name: string
  branchIds: string[]
  lockedUntil: string | null
  onShiftDevice: string | null
  lastShiftAt: string | null
}

export async function listCounterStaff(restaurantId: string): Promise<CounterStaffMember[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc("identity_counter_staff", { p_restaurant: restaurantId })
  if (error) throw new Error(`Failed to load counter staff: ${error.message}`)
  const rows = (Array.isArray(data) ? data : []) as {
    member_id: string
    name: string
    branch_ids: string[]
    locked_until: string | null
    on_shift_device: string | null
    last_shift_at: string | null
  }[]
  return rows.map((r) => ({
    memberId: r.member_id,
    name: r.name,
    branchIds: r.branch_ids ?? [],
    lockedUntil: r.locked_until,
    onShiftDevice: r.on_shift_device,
    lastShiftAt: r.last_shift_at,
  }))
}

/**
 * Adds a counter staff member: a hidden Supabase user (undeliverable address, no password) plus
 * a pin_staff membership and PIN, in one RPC. Authorises before touching the service role.
 */
export async function addCounterStaff(input: {
  actorId: string
  restaurantId: string
  name: string
  branchIds: string[]
  pin: string
}): Promise<Result> {
  const problem = pinProblem(input.pin)
  if (problem) return { ok: false, error: problem, field: "pin" }
  const key = pepper()
  const admin = createAdminClient()
  if (!key || !admin) return { ok: false, error: NOT_SET_UP }

  if (!(await myPermissions(input.restaurantId)).includes("staff.manage")) {
    return { ok: false, error: "You don't have permission to do that." }
  }
  if (!(await hasRecentAuth())) return { ok: false, ...MESSAGES.recent_auth_required! }
  if (!(await rateLimit(`pinstaff:add:${input.actorId}`, 30, 60 * 60))) {
    return { ok: false, error: "Too many changes. Try again later." }
  }

  const userId = randomUUID()
  const { error: createError } = await admin.auth.admin.createUser({
    id: userId,
    email: hiddenStaffEmail(userId),
    email_confirm: true,
    app_metadata: { mooko_kind: "pin_staff" },
  })
  if (createError) {
    console.error("[identity] createUser failed", createError.code, createError.message)
    return { ok: false, error: "Couldn't add this person. Try again." }
  }

  const supabase = await createClient()
  const { error } = await supabase.rpc("identity_add_pin_staff", {
    p_restaurant: input.restaurantId,
    p_user: userId,
    p_name: input.name,
    p_branches: [...new Set(input.branchIds)],
    p_pin_hmac: pinHmac(input.restaurantId, input.pin, key),
  })
  if (error) {
    // Nothing references the hidden user yet: remove it so failed attempts leave no trace.
    const { error: deleteError } = await admin.auth.admin.deleteUser(userId)
    if (deleteError) console.error("[identity] cleanup deleteUser failed", deleteError.message)
    return rpcError(error, "identity.add")
  }
  return { ok: true, message: `${input.name.trim()} can now sign in on a registered device.` }
}

export async function setCounterStaffPin(input: { memberId: string; pin: string }): Promise<Result> {
  const problem = pinProblem(input.pin)
  if (problem) return { ok: false, error: problem, field: "pin" }
  const key = pepper()
  if (!key) return { ok: false, error: NOT_SET_UP }
  const supabase = await createClient()
  // RLS: only owners/managers of the member's restaurant see the row.
  const { data: member, error: readError } = await supabase
    .from("restaurant_members")
    .select("restaurant_id")
    .eq("id", input.memberId)
    .eq("role", "pin_staff")
    .maybeSingle()
  if (readError) return rpcError(readError, "identity.pin.read")
  if (!member) return { ok: false, ...MESSAGES.not_found! }
  const { error } = await supabase.rpc("identity_set_pin", {
    p_member: input.memberId,
    p_pin_hmac: pinHmac(member.restaurant_id, input.pin, key),
  })
  if (error) return rpcError(error, "identity.pin")
  return { ok: true, message: "PIN changed. Any open shift was signed out." }
}

export async function unlockCounterStaff(memberId: string): Promise<Result> {
  const supabase = await createClient()
  const { error } = await supabase.rpc("identity_unlock_staff", { p_member: memberId })
  if (error) return rpcError(error, "identity.unlock")
  return { ok: true, message: "Unlocked. They can try their PIN again." }
}

export async function removeCounterStaff(memberId: string): Promise<Result> {
  const supabase = await createClient()
  const { error } = await supabase.rpc("identity_remove_pin_staff", { p_member: memberId })
  if (error) return rpcError(error, "identity.remove")
  return { ok: true, message: "Removed. Their shift, if any, has ended." }
}

// ---------------------------------------------------------------------------------------------
// Devices
// ---------------------------------------------------------------------------------------------

async function readDeviceCookie() {
  return parseDeviceCookie((await cookies()).get(DEVICE_COOKIE)?.value)
}

export type RegisteredDevice = {
  id: string
  branchId: string
  label: string
  createdAt: string
  lastSeenAt: string | null
  isThisDevice: boolean
}

export async function listDevices(restaurantId: string): Promise<RegisteredDevice[]> {
  const supabase = await createClient()
  const [{ data, error }, current] = await Promise.all([
    supabase
      .from("devices")
      .select("id, branch_id, label, created_at, last_seen_at")
      .eq("restaurant_id", restaurantId)
      .is("revoked_at", null)
      .order("created_at", { ascending: false }),
    readDeviceCookie(),
  ])
  if (error) throw new Error(`Failed to load devices: ${error.message}`)
  return (data ?? []).map((d) => ({
    id: d.id,
    branchId: d.branch_id,
    label: d.label,
    createdAt: d.created_at,
    lastSeenAt: d.last_seen_at,
    isThisDevice: current?.deviceId === d.id,
  }))
}

/** Registers the browser making the request as a counter device and stores its cookie. */
export async function registerThisDevice(input: { restaurantId: string; branchId: string; label: string }): Promise<Result> {
  const secret = newDeviceSecret()
  const supabase = await createClient()
  const { data: deviceId, error } = await supabase.rpc("identity_register_device", {
    p_restaurant: input.restaurantId,
    p_branch: input.branchId,
    p_label: input.label,
    p_secret_hash: hashDeviceSecret(secret),
  })
  if (error || !deviceId) return error ? rpcError(error, "identity.device.register") : { ok: false, error: "Try again." }
  ;(await cookies()).set(DEVICE_COOKIE, formatDeviceCookie({ deviceId, secret }), {
    httpOnly: true,
    secure: sessionCookieOptions.secure,
    sameSite: "lax",
    path: "/",
    maxAge: DEVICE_COOKIE_MAX_AGE,
  })
  return { ok: true, message: "This device is registered. Staff sign in at /staff." }
}

export async function revokeDevice(deviceId: string): Promise<Result> {
  const supabase = await createClient()
  const { error } = await supabase.rpc("identity_revoke_device", { p_device: deviceId })
  if (error) return rpcError(error, "identity.device.revoke")
  const jar = await cookies()
  if (parseDeviceCookie(jar.get(DEVICE_COOKIE)?.value)?.deviceId === deviceId) jar.delete(DEVICE_COOKIE)
  return { ok: true, message: "Device removed. Anyone signed in on it was signed out." }
}

// ---------------------------------------------------------------------------------------------
// Counter: PIN sign-in on a registered device
// ---------------------------------------------------------------------------------------------

export type CounterDevice = {
  restaurantId: string
  restaurantName: string
  branchName: string
  deviceLabel: string
  staff: { memberId: string; name: string; lockedUntil: string | null }[]
}

/** The registered device this browser holds a cookie for, with its name tiles; null if none. */
export async function getCounterDevice(): Promise<CounterDevice | null> {
  const credential = await readDeviceCookie()
  const admin = createAdminClient()
  if (!credential || !admin) return null
  const { data, error } = await admin.rpc("identity_device_tiles", {
    p_device: credential.deviceId,
    p_secret_hash: hashDeviceSecret(credential.secret),
  })
  if (error) throw new Error(`Failed to load device: ${error.message}`)
  if (!data || typeof data !== "object" || Array.isArray(data)) return null
  const d = data as {
    restaurant_id: string
    restaurant_name: string
    branch_name: string
    device_label: string
    staff: { member_id: string; name: string; locked_until: string | null }[]
  }
  return {
    restaurantId: d.restaurant_id,
    restaurantName: d.restaurant_name,
    branchName: d.branch_name,
    deviceLabel: d.device_label,
    staff: (d.staff ?? []).map((s) => ({ memberId: s.member_id, name: s.name, lockedUntil: s.locked_until })),
  }
}

/** The registered device this browser holds a valid cookie for (its id), or null. */
export async function getCounterDeviceId(): Promise<string | null> {
  const credential = await readDeviceCookie()
  const admin = createAdminClient()
  if (!credential || !admin) return null
  const { data, error } = await admin.rpc("identity_device_check", {
    p_device: credential.deviceId,
    p_secret_hash: hashDeviceSecret(credential.secret),
  })
  if (error) throw new Error(`Failed to check device: ${error.message}`)
  return typeof data === "string" ? data : null
}

/** A branch's registered, unrevoked devices (read API for order alerts). */
export async function getBranchDeviceIds(branchId: string): Promise<string[]> {
  const admin = createAdminClient()
  if (!admin) return []
  const { data, error } = await admin.rpc("identity_branch_devices", { p_branch: branchId })
  if (error) throw new Error(`Failed to load branch devices: ${error.message}`)
  return Array.isArray(data) ? (data as string[]) : []
}

export type PinSignInResult =
  | { status: "ok" }
  | { status: "wrong"; attemptsLeft: number }
  | { status: "locked"; lockedUntil: string }
  | { status: "not_allowed" | "device_invalid" | "rate_limited" | "unavailable" }

/**
 * One PIN attempt. On success mints a normal Supabase session for the member's hidden user on
 * this browser (generateLink sends nothing; verifyOtp redeems the token at once) and binds it
 * to the staff session, so RLS and every RPC see a live, device-bound counter session.
 */
export async function pinSignIn(memberId: string, pin: string): Promise<PinSignInResult> {
  const credential = await readDeviceCookie()
  if (!credential) return { status: "device_invalid" }
  const key = pepper()
  const admin = createAdminClient()
  if (!key || !admin) return { status: "unavailable" }
  if (!(await rateLimit(`pin:device:${credential.deviceId}`, 20, 15 * 60))) return { status: "rate_limited" }

  const secretHash = hashDeviceSecret(credential.secret)
  const device = await getCounterDevice()
  if (!device) return { status: "device_invalid" }

  const { data, error } = await admin.rpc("identity_pin_login", {
    p_device: credential.deviceId,
    p_secret_hash: secretHash,
    p_member: memberId,
    p_pin_hmac: pinHmac(device.restaurantId, pin, key),
  })
  if (error || !data || typeof data !== "object" || Array.isArray(data)) {
    console.error("[identity] pin login failed", error?.code, error?.message)
    return { status: "unavailable" }
  }
  const r = data as { status: string; attempts_left?: number; locked_until?: string; staff_session_id?: string; user_id?: string }
  if (r.status === "wrong") return { status: "wrong", attemptsLeft: r.attempts_left ?? 0 }
  if (r.status === "locked") return { status: "locked", lockedUntil: r.locked_until ?? new Date().toISOString() }
  if (r.status === "not_allowed" || r.status === "device_invalid") return { status: r.status }
  if (r.status !== "ok" || !r.staff_session_id || !r.user_id) return { status: "unavailable" }

  if (await mintStaffSession(r.user_id, r.staff_session_id)) return { status: "ok" }
  await admin
    .from("staff_sessions")
    .update({ ended_at: new Date().toISOString(), end_reason: "not_bound" })
    .eq("id", r.staff_session_id)
    .is("ended_at", null)
  return { status: "unavailable" }
}

async function mintStaffSession(userId: string, staffSessionId: string): Promise<boolean> {
  const admin = createAdminClient()
  if (!admin) return false
  const { data: link, error: linkError } = await admin.auth.admin.generateLink({
    type: "magiclink",
    email: hiddenStaffEmail(userId),
  })
  const tokenHash = link?.properties?.hashed_token
  if (linkError || !tokenHash) {
    console.error("[identity] generateLink failed", linkError?.code, linkError?.message)
    return false
  }
  const supabase = await createClient()
  const { data: verified, error: verifyError } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "email" })
  if (verifyError || verified.user?.id !== userId) {
    console.error("[identity] verifyOtp failed", verifyError?.code, verifyError?.message)
    if (!verifyError) await supabase.auth.signOut({ scope: "local" })
    return false
  }
  const { data: bound, error: bindError } = await supabase.rpc("identity_bind_staff_session", {
    p_staff_session: staffSessionId,
  })
  if (bindError || !bound) {
    console.error("[identity] bind failed", bindError?.code, bindError?.message)
    await supabase.auth.signOut({ scope: "local" })
    return false
  }
  return true
}

export type StaffSession =
  | {
      ok: true
      memberId: string
      name: string
      restaurantId: string
      restaurantName: string
      restaurantSlug: string
      branchName: string
      deviceLabel: string
      endsAt: string
    }
  | { ok: false; reason: "none" | "signed_out" | "idle" | "shift_limit" | "device_revoked" | "member_removed" | "pin_reset" | "replaced" | "not_bound" }

/**
 * The counter session of the signed-in hidden user. A live session is touched (idle timer);
 * an expired one is ended with its reason. Not a counter user: { ok: false, reason: "none" }.
 */
export async function getStaffSession(): Promise<StaffSession> {
  const supabase = await createClient()
  const { data: claims } = await supabase.auth.getClaims()
  if (!isHiddenStaffEmail(typeof claims?.claims?.email === "string" ? claims.claims.email : null)) {
    return { ok: false, reason: "none" }
  }
  const { data, error } = await supabase.rpc("identity_staff_session")
  if (error) throw new Error(`Failed to load staff session: ${error.message}`)
  const s = (data ?? {}) as Record<string, unknown>
  if (s.ok !== true) return { ok: false, reason: (s.reason as Exclude<StaffSession, { ok: true }>["reason"]) ?? "none" }
  return {
    ok: true,
    memberId: String(s.member_id),
    name: String(s.name),
    restaurantId: String(s.restaurant_id),
    restaurantName: String(s.restaurant_name),
    restaurantSlug: String(s.restaurant_slug),
    branchName: String(s.branch_name),
    deviceLabel: String(s.device_label),
    endsAt: String(s.ends_at),
  }
}

/** Ends the counter session and signs this browser out (revokes the refresh token). */
export async function endShift(): Promise<void> {
  const supabase = await createClient()
  const { error } = await supabase.rpc("identity_end_staff_session")
  if (error) console.error("[identity] end shift failed", error.code, error.message)
  await supabase.auth.signOut({ scope: "local" })
}

export type CounterMenuCategory = {
  id: string
  name: string
  items: { id: string; name: string; isAvailable: boolean; priceMinor: number; currency: string }[]
}

export async function getCounterMenu(): Promise<CounterMenuCategory[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc("identity_staff_menu")
  if (error) throw new Error(`Failed to load menu: ${error.message}`)
  const rows = (Array.isArray(data) ? data : []) as {
    id: string
    name: string
    items: { id: string; name: string; is_available: boolean; price_minor: number; currency: string }[]
  }[]
  return rows.map((c) => ({
    id: c.id,
    name: c.name,
    items: (c.items ?? []).map((i) => ({
      id: i.id,
      name: i.name,
      isAvailable: i.is_available,
      priceMinor: Number(i.price_minor),
      currency: i.currency,
    })),
  }))
}

/** Returns the restaurant's slug so the caller can refresh the public page cache. */
export async function setCounterAvailability(itemId: string, available: boolean): Promise<Result<{ slug: string }>> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc("identity_staff_set_availability", { p_item: itemId, p_available: available })
  if (error) {
    if (error.code === "42501") return { ok: false, error: "Your shift has ended. Sign in again with your PIN." }
    return rpcError(error, "identity.availability")
  }
  return { ok: true, data: { slug: data ?? "" }, message: available ? "Marked available." : "Marked sold out." }
}
