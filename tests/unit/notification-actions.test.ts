import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
const refresh = vi.fn()
vi.mock("next/cache", () => ({ refresh, updateTag: vi.fn(), cacheTag: vi.fn(), cacheLife: vi.fn() }))
const requireUser = vi.fn(async () => ({ id: "user-1" }))
vi.mock("@/features/auth/session", () => ({ requireUser }))
const getMyRestaurants = vi.fn()
vi.mock("@/features/restaurants/queries", () => ({ getMyRestaurants }))
const rateLimit = vi.fn(async () => true)
vi.mock("@/lib/security/rate-limit", () => ({ rateLimit }))
const getCurrentCustomer = vi.fn()
const setRestaurantConsent = vi.fn(async () => ({ ok: true }))
vi.mock("@/lib/engines/identity", () => ({ getCurrentCustomer, setRestaurantConsent }))
const engine = {
  isNotificationsEnabled: vi.fn(() => true),
  getPushPublicKey: vi.fn((): string | null => "BPublicKey"),
  addPushDevice: vi.fn(async () => undefined),
  removePushDevice: vi.fn(async () => undefined),
  setGuestRule: vi.fn(async () => ({ ok: true })),
  setMyNotificationPref: vi.fn(async () => ({ ok: true })),
}
vi.mock("@/lib/engines/notification", () => engine)
const isAnalyticsEnabled = vi.fn(() => true)
vi.mock("@/lib/engines/analytics", () => ({ isAnalyticsEnabled }))

const { disablePushAction, enablePushAction, setGuestRuleAction, setOffersConsentAction, setWeeklyDigestAction } = await import(
  "@/features/notifications/actions"
)

const R = "6f1c0d0e-3b7a-4c1e-9a52-2f0f6c1b9a10"
const sub = (more: Record<string, unknown> = {}) => ({
  restaurantId: R,
  endpoint: "https://fcm.googleapis.com/fcm/send/abc",
  keys: { p256dh: "B".repeat(87), auth: "a".repeat(22) },
  platform: "android",
  offers: false,
  ...more,
})

beforeEach(() => {
  vi.clearAllMocks()
  engine.isNotificationsEnabled.mockReturnValue(true)
  engine.getPushPublicKey.mockReturnValue("BPublicKey")
  getCurrentCustomer.mockResolvedValue({ id: "cust-1" })
})

describe("enablePushAction", () => {
  it("saves the subscription for the cookie's customer, and consent only when asked", async () => {
    expect(await enablePushAction(sub())).toMatchObject({ ok: true })
    expect(engine.addPushDevice).toHaveBeenCalledWith("cust-1", {
      endpoint: "https://fcm.googleapis.com/fcm/send/abc",
      p256dh: "B".repeat(87),
      auth: "a".repeat(22),
      platform: "android",
    })
    expect(setRestaurantConsent).not.toHaveBeenCalled()
    await enablePushAction(sub({ offers: true }))
    expect(setRestaurantConsent).toHaveBeenCalledWith(R, "push", true)
  })

  it("refuses when push is off, without a profile, or with a bad subscription", async () => {
    engine.getPushPublicKey.mockReturnValueOnce(null)
    expect(await enablePushAction(sub())).toMatchObject({ ok: false })
    getCurrentCustomer.mockResolvedValueOnce(null)
    expect(await enablePushAction(sub())).toMatchObject({ ok: false })
    expect(await enablePushAction(sub({ endpoint: "http://insecure.example/x" }))).toMatchObject({ ok: false })
    expect(await enablePushAction(sub({ keys: { p256dh: "<script>", auth: "a".repeat(22) } }))).toMatchObject({ ok: false })
    expect(engine.addPushDevice).not.toHaveBeenCalled()
  })

  it("is rate limited per guest", async () => {
    rateLimit.mockResolvedValueOnce(false)
    expect(await enablePushAction(sub())).toMatchObject({ ok: false })
    expect(engine.addPushDevice).not.toHaveBeenCalled()
  })
})

describe("guest switches", () => {
  it("turns a device off and sets offers consent", async () => {
    expect(await disablePushAction({ endpoint: "https://fcm.googleapis.com/fcm/send/abc" })).toMatchObject({ ok: true })
    expect(engine.removePushDevice).toHaveBeenCalledWith("cust-1", "https://fcm.googleapis.com/fcm/send/abc")
    expect(await setOffersConsentAction({ restaurantId: R, granted: false })).toMatchObject({ ok: true })
    expect(setRestaurantConsent).toHaveBeenCalledWith(R, "push", false)
  })

  it("does nothing while the flag is off", async () => {
    engine.isNotificationsEnabled.mockReturnValue(false)
    expect(await disablePushAction({ endpoint: "https://x.example/a" })).toMatchObject({ ok: false })
    expect(await setOffersConsentAction({ restaurantId: R, granted: true })).toMatchObject({ ok: false })
    expect(await setGuestRuleAction({ restaurantId: R, ruleKey: "stamp_earned", enabled: false })).toMatchObject({ ok: false })
    expect(engine.removePushDevice).not.toHaveBeenCalled()
    expect(engine.setGuestRule).not.toHaveBeenCalled()
  })
})

describe("setGuestRuleAction", () => {
  it("lets owners and managers switch a message, not staff", async () => {
    getMyRestaurants.mockResolvedValue([{ role: "manager", restaurant: { id: R, slug: "cafe" } }])
    expect(await setGuestRuleAction({ restaurantId: R, ruleKey: "stamp_earned", enabled: false })).toMatchObject({ ok: true })
    expect(engine.setGuestRule).toHaveBeenCalledWith(R, "stamp_earned", false)
    getMyRestaurants.mockResolvedValue([{ role: "staff", restaurant: { id: R, slug: "cafe" } }])
    expect(await setGuestRuleAction({ restaurantId: R, ruleKey: "stamp_earned", enabled: true })).toMatchObject({ ok: false })
    expect(engine.setGuestRule).toHaveBeenCalledTimes(1)
  })
})

describe("setWeeklyDigestAction", () => {
  it("lets an owner switch their own weekly summary, not managers, and not while analytics is off", async () => {
    getMyRestaurants.mockResolvedValue([{ role: "owner", restaurant: { id: R, slug: "cafe" } }])
    expect(await setWeeklyDigestAction({ restaurantId: R, enabled: false })).toMatchObject({ ok: true })
    expect(engine.setMyNotificationPref).toHaveBeenCalledWith(R, "weekly_digest", false)
    getMyRestaurants.mockResolvedValue([{ role: "manager", restaurant: { id: R, slug: "cafe" } }])
    expect(await setWeeklyDigestAction({ restaurantId: R, enabled: true })).toMatchObject({ ok: false })
    isAnalyticsEnabled.mockReturnValueOnce(false)
    expect(await setWeeklyDigestAction({ restaurantId: R, enabled: true })).toMatchObject({ ok: false })
    expect(engine.setMyNotificationPref).toHaveBeenCalledTimes(1)
  })
})