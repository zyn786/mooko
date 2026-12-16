import { createHash } from "node:crypto"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
vi.mock("@/config/env", () => ({ appUrl: "http://localhost:3000", publicEnv: {} }))
vi.mock("@/lib/supabase/options", () => ({ sessionCookieOptions: { path: "/", sameSite: "lax", secure: false } }))

// --- cookies, navigation, cache -----------------------------------------------------------------
const jar = new Map<string, string>()
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
    delete: (name: string) => void jar.delete(name),
    getAll: () => [...jar].map(([name, value]) => ({ name, value })),
  }),
}))
vi.mock("next/cache", () => ({ refresh: vi.fn(), updateTag: vi.fn() }))
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT ${to}`)
  },
}))

// --- Supabase --------------------------------------------------------------------------------
const userRpc = vi.fn()
const adminRpc = vi.fn()
const getClaims = vi.fn()
const verifyOtp = vi.fn()
const signOut = vi.fn()
const createUser = vi.fn()
const deleteUser = vi.fn()
const generateLink = vi.fn()
const adminUpdate = vi.fn()
const memberLookup = vi.fn()

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    rpc: userRpc,
    auth: { getClaims, verifyOtp, signOut },
    from: () => {
      const q = { select: () => q, eq: () => q, maybeSingle: memberLookup }
      return q
    },
  }),
}))
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    rpc: adminRpc,
    auth: { admin: { createUser, deleteUser, generateLink } },
    from: () => {
      const q = { update: (v: unknown) => (adminUpdate(v), q), eq: () => q, is: async () => ({ error: null }) }
      return q
    },
  }),
}))
const rateLimit = vi.fn()
vi.mock("@/lib/security/rate-limit", () => ({ rateLimit: (...a: unknown[]) => rateLimit(...a) }))

// --- Dashboard membership (actions re-check the role) --------------------------------------------
const OWNER = "5b0b6d3c-8a4f-4c9e-9b8a-1f2e3d4c5b6a"
const RID = "0b9f3a52-6c1e-4a5f-9d1e-2f6a7b8c9d0e"
const MEMBER = "7c1d2e3f-4a5b-4c6d-8e9f-0a1b2c3d4e5f"
const DEVICE = "9e8d7c6b-5a49-4382-9716-a5b4c3d2e1f0"
let myRole: "owner" | "manager" | "staff" = "owner"
vi.mock("@/features/auth/session", () => ({
  requireUser: async () => ({ id: OWNER, email: "owner@example.com", aal: "aal1" }),
}))
vi.mock("@/features/restaurants/queries", () => ({
  getMyRestaurants: async () => [{ memberId: "m", role: myRole, restaurant: { id: RID, slug: "cafe" } }],
}))

const { pinHmac, pinProblem } = await import("@/lib/engines/identity/pin")
const device = await import("@/lib/engines/identity/device")
const auth = await import("@/lib/engines/identity/auth")
const identity = await import("@/lib/engines/identity")
const actions = await import("@/features/identity/actions")
const { isV2Enabled } = await import("@/config/flags")
const { emailSchema } = await import("@/features/auth/schemas")
const { isTestAddress } = await import("@/lib/mailer")

const PEPPER = "p".repeat(40)
const now = () => Math.floor(Date.now() / 1000)
const freshClaims = () => ({ data: { claims: { sub: OWNER, amr: [{ method: "otp", timestamp: now() - 60 }] } } })
const staleClaims = () => ({ data: { claims: { sub: OWNER, amr: [{ method: "otp", timestamp: now() - 3600 }] } } })

beforeEach(() => {
  vi.stubEnv("V2_EVENTS", "on")
  vi.stubEnv("V2_IDENTITY", "on")
  vi.stubEnv("STAFF_PIN_PEPPER", PEPPER)
  for (const f of [userRpc, adminRpc, getClaims, verifyOtp, signOut, createUser, deleteUser, generateLink, adminUpdate, memberLookup]) {
    f.mockReset()
  }
  rateLimit.mockReset().mockResolvedValue(true)
  jar.clear()
  myRole = "owner"
})
afterEach(() => vi.unstubAllEnvs())

describe("PIN rules", () => {
  it("accepts ordinary PINs", () => {
    for (const pin of ["4831", "7392", "0571", "1990"]) expect(pinProblem(pin)).toBeNull()
  })
  it("refuses trivial and malformed PINs", () => {
    for (const pin of ["0000", "7777", "1234", "4321", "0123", "8901", "2109", "1212", "1122", "2580", "1004", "6969", "2000", "2024", "2030"]) {
      expect(pinProblem(pin), pin).not.toBeNull()
    }
    for (const pin of ["123", "12345", "12a4", "", " 4831"]) expect(pinProblem(pin), pin).toBe("Enter 4 digits.")
  })
  it("HMAC is keyed by the pepper and the restaurant, never the bare PIN", () => {
    const a = pinHmac(RID, "4831", PEPPER)
    expect(a).toMatch(/^[0-9a-f]{64}$/)
    expect(pinHmac(RID, "4831", PEPPER)).toBe(a)
    expect(pinHmac(OWNER, "4831", PEPPER)).not.toBe(a)
    expect(pinHmac(RID, "4831", "q".repeat(40))).not.toBe(a)
    expect(a).not.toBe(createHash("sha256").update("4831").digest("hex"))
  })
})

describe("device cookie", () => {
  it("round-trips and stores only a SHA-256 of the secret", () => {
    const secret = device.newDeviceSecret()
    expect(secret).toMatch(/^[A-Za-z0-9_-]{43}$/)
    const value = device.formatDeviceCookie({ deviceId: DEVICE, secret })
    expect(device.parseDeviceCookie(value)).toEqual({ deviceId: DEVICE, secret })
    expect(device.hashDeviceSecret(secret)).toBe(createHash("sha256").update(secret).digest("hex"))
  })
  it("rejects anything malformed", () => {
    const secret = device.newDeviceSecret()
    for (const bad of [undefined, "", DEVICE, `${DEVICE}.`, `not-a-uuid.${secret}`, `${DEVICE}.short`, `${DEVICE}.${secret}x`, `${DEVICE}.${secret.slice(0, -1)}!`]) {
      expect(device.parseDeviceCookie(bad), String(bad)).toBeNull()
    }
  })
})

describe("recent sign-in (JWT amr)", () => {
  it("uses the newest amr timestamp", () => {
    const claims = { amr: [{ method: "otp", timestamp: 1000 }, { method: "totp", timestamp: 1500 }] }
    expect(auth.authAgeSeconds(claims, 1600)).toBe(100)
    expect(auth.isRecentAuth(claims, 1500 + 900)).toBe(true)
    expect(auth.isRecentAuth(claims, 1500 + 901)).toBe(false)
  })
  it("treats a missing or odd amr as not recent", () => {
    for (const claims of [null, {}, { amr: "otp" }, { amr: ["otp"] }, { amr: [{ timestamp: "1500" }] }]) {
      expect(auth.isRecentAuth(claims as never, 1600)).toBe(false)
    }
  })
  it("recognises hidden counter-staff addresses", () => {
    expect(auth.hiddenStaffEmail(OWNER)).toBe(`pin-${OWNER}@staff.mooko.invalid`)
    expect(auth.isHiddenStaffEmail(`pin-${OWNER}@STAFF.mooko.invalid`)).toBe(true)
    expect(auth.isHiddenStaffEmail("owner@example.com")).toBe(false)
    expect(auth.isHiddenStaffEmail(null)).toBe(false)
  })
})

describe("guards outside the engine", () => {
  it("V2_IDENTITY needs V2_EVENTS", () => {
    expect(isV2Enabled("IDENTITY", { V2_IDENTITY: "on" })).toBe(false)
    expect(isV2Enabled("IDENTITY", { V2_IDENTITY: "on", V2_EVENTS: "on" })).toBe(true)
    expect(isV2Enabled("IDENTITY", { V2_EVENTS: "on" })).toBe(false)
  })
  it("sign-in and invites refuse .invalid addresses; the mailer never sends to them", () => {
    expect(emailSchema.safeParse(`pin-${OWNER}@staff.mooko.invalid`).success).toBe(false)
    expect(emailSchema.safeParse("owner@example.com").success).toBe(true)
    expect(isTestAddress(`pin-${OWNER}@staff.mooko.invalid`)).toBe(true)
  })
})

describe("adding counter staff", () => {
  const input = { actorId: OWNER, restaurantId: RID, name: "Bilal", branchIds: [], pin: "4831" }

  it("refuses a trivial PIN before touching anything", async () => {
    const r = await identity.addCounterStaff({ ...input, pin: "1234" })
    expect(r).toMatchObject({ ok: false, field: "pin" })
    expect(userRpc).not.toHaveBeenCalled()
    expect(createUser).not.toHaveBeenCalled()
  })
  it("is off without a pepper", async () => {
    vi.stubEnv("STAFF_PIN_PEPPER", "")
    expect(await identity.addCounterStaff(input)).toMatchObject({ ok: false })
    expect(createUser).not.toHaveBeenCalled()
  })
  it("checks permission and recent sign-in before using the service role", async () => {
    userRpc.mockResolvedValueOnce({ data: ["menu.availability"], error: null })
    expect(await identity.addCounterStaff(input)).toMatchObject({ ok: false })
    expect(createUser).not.toHaveBeenCalled()

    userRpc.mockResolvedValueOnce({ data: ["staff.manage"], error: null })
    getClaims.mockResolvedValueOnce(staleClaims())
    expect(await identity.addCounterStaff(input)).toMatchObject({ ok: false, error: expect.stringMatching(/confirm/i) })
    expect(createUser).not.toHaveBeenCalled()
  })
  it("creates a hidden user and sends only the HMAC", async () => {
    userRpc.mockResolvedValueOnce({ data: ["staff.manage"], error: null }).mockResolvedValueOnce({ data: MEMBER, error: null })
    getClaims.mockResolvedValueOnce(freshClaims())
    createUser.mockResolvedValueOnce({ data: { user: {} }, error: null })
    expect(await identity.addCounterStaff(input)).toMatchObject({ ok: true })
    const created = createUser.mock.calls[0]![0] as { id: string; email: string; email_confirm: boolean; password?: string }
    expect(created.email).toBe(`pin-${created.id}@staff.mooko.invalid`)
    expect(created.password).toBeUndefined()
    expect(userRpc).toHaveBeenLastCalledWith("identity_add_pin_staff", {
      p_restaurant: RID,
      p_user: created.id,
      p_name: "Bilal",
      p_branches: [],
      p_pin_hmac: pinHmac(RID, "4831", PEPPER),
    })
    expect(JSON.stringify(userRpc.mock.calls)).not.toContain('"4831"')
  })
  it("deletes the hidden user when the RPC refuses, and maps the error", async () => {
    userRpc
      .mockResolvedValueOnce({ data: ["staff.manage"], error: null })
      .mockResolvedValueOnce({ data: null, error: { code: "P0001", message: "pin_in_use" } })
    getClaims.mockResolvedValueOnce(freshClaims())
    createUser.mockResolvedValueOnce({ data: { user: {} }, error: null })
    deleteUser.mockResolvedValueOnce({ error: null })
    const r = await identity.addCounterStaff(input)
    expect(r).toMatchObject({ ok: false, field: "pin" })
    expect(deleteUser).toHaveBeenCalledWith(createUser.mock.calls[0]![0].id)
  })
})

describe("PIN sign-in on a device", () => {
  const secret = device.newDeviceSecret()
  const tiles = { restaurant_id: RID, restaurant_name: "Cafe", branch_name: "Main", device_label: "Counter", staff: [] }

  it("needs the device cookie", async () => {
    expect(await identity.pinSignIn(MEMBER, "4831")).toEqual({ status: "device_invalid" })
    expect(adminRpc).not.toHaveBeenCalled()
  })
  it("is rate limited per device", async () => {
    jar.set(device.DEVICE_COOKIE, device.formatDeviceCookie({ deviceId: DEVICE, secret }))
    rateLimit.mockResolvedValueOnce(false)
    expect(await identity.pinSignIn(MEMBER, "4831")).toEqual({ status: "rate_limited" })
    expect(rateLimit).toHaveBeenCalledWith(`pin:device:${DEVICE}`, 20, 900)
  })
  it("passes wrong and locked through without minting a session", async () => {
    jar.set(device.DEVICE_COOKIE, device.formatDeviceCookie({ deviceId: DEVICE, secret }))
    adminRpc.mockResolvedValueOnce({ data: tiles, error: null }).mockResolvedValueOnce({ data: { status: "wrong", attempts_left: 3 }, error: null })
    expect(await identity.pinSignIn(MEMBER, "4831")).toEqual({ status: "wrong", attemptsLeft: 3 })
    expect(adminRpc).toHaveBeenLastCalledWith("identity_pin_login", {
      p_device: DEVICE,
      p_secret_hash: device.hashDeviceSecret(secret),
      p_member: MEMBER,
      p_pin_hmac: pinHmac(RID, "4831", PEPPER),
    })
    expect(generateLink).not.toHaveBeenCalled()
  })
  it("mints and binds a session for the hidden user", async () => {
    jar.set(device.DEVICE_COOKIE, device.formatDeviceCookie({ deviceId: DEVICE, secret }))
    adminRpc
      .mockResolvedValueOnce({ data: tiles, error: null })
      .mockResolvedValueOnce({ data: { status: "ok", staff_session_id: "s-1", user_id: OWNER }, error: null })
    generateLink.mockResolvedValueOnce({ data: { properties: { hashed_token: "th" } }, error: null })
    verifyOtp.mockResolvedValueOnce({ data: { user: { id: OWNER }, session: {} }, error: null })
    userRpc.mockResolvedValueOnce({ data: true, error: null })
    expect(await identity.pinSignIn(MEMBER, "4831")).toEqual({ status: "ok" })
    expect(generateLink).toHaveBeenCalledWith({ type: "magiclink", email: `pin-${OWNER}@staff.mooko.invalid` })
    expect(verifyOtp).toHaveBeenCalledWith({ token_hash: "th", type: "email" })
    expect(userRpc).toHaveBeenCalledWith("identity_bind_staff_session", { p_staff_session: "s-1" })
  })
  it("signs out and ends the staff session when binding fails", async () => {
    jar.set(device.DEVICE_COOKIE, device.formatDeviceCookie({ deviceId: DEVICE, secret }))
    adminRpc
      .mockResolvedValueOnce({ data: tiles, error: null })
      .mockResolvedValueOnce({ data: { status: "ok", staff_session_id: "s-1", user_id: OWNER }, error: null })
    generateLink.mockResolvedValueOnce({ data: { properties: { hashed_token: "th" } }, error: null })
    verifyOtp.mockResolvedValueOnce({ data: { user: { id: OWNER }, session: {} }, error: null })
    userRpc.mockResolvedValueOnce({ data: false, error: null })
    expect(await identity.pinSignIn(MEMBER, "4831")).toEqual({ status: "unavailable" })
    expect(signOut).toHaveBeenCalledWith({ scope: "local" })
    expect(adminUpdate).toHaveBeenCalledWith(expect.objectContaining({ end_reason: "not_bound" }))
  })
})

describe("server actions re-check flag, input and role", () => {
  it("do nothing with the flag off", async () => {
    vi.stubEnv("V2_IDENTITY", "off")
    expect(await actions.addCounterStaffAction({})).toMatchObject({ ok: false, error: "This feature isn't available." })
    expect(await actions.registerDeviceAction({})).toMatchObject({ ok: false })
    expect(await actions.pinSignInAction({ memberId: MEMBER, pin: "4831" })).toEqual({ status: "unavailable" })
    expect(userRpc).not.toHaveBeenCalled()
    expect(adminRpc).not.toHaveBeenCalled()
  })
  it("validate input with Zod", async () => {
    const r = await actions.addCounterStaffAction({ restaurantId: RID, name: "", branchIds: [], pin: "4831" })
    expect(r).toMatchObject({ ok: false, fieldErrors: { name: expect.any(String) } })
    expect(await actions.revokeDeviceAction({ deviceId: "nope" })).toMatchObject({ ok: false, error: "Invalid request." })
  })
  it("refuse email staff (owner/manager only)", async () => {
    myRole = "staff"
    expect(await actions.addCounterStaffAction({ restaurantId: RID, name: "Bilal", branchIds: [], pin: "4831" })).toMatchObject({
      ok: false,
      error: expect.stringMatching(/permission/),
    })
    expect(await actions.registerDeviceAction({ restaurantId: RID, branchId: DEVICE, label: "Counter" })).toMatchObject({ ok: false })
    expect(await actions.removeCounterStaffAction({ memberId: MEMBER })).toMatchObject({ ok: false })
    expect(userRpc).not.toHaveBeenCalled()
  })
  it("counter availability needs a live staff session", async () => {
    getClaims.mockResolvedValueOnce({ data: { claims: { email: "owner@example.com" } } })
    expect(await actions.setCounterAvailabilityAction({ itemId: MEMBER, isAvailable: false })).toMatchObject({ ok: false })
    expect(userRpc).not.toHaveBeenCalled()
  })
})
