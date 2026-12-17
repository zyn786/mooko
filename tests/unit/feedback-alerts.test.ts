import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
vi.mock("next/cache", () => ({ refresh: vi.fn() }))
vi.mock("next/navigation", () => ({ redirect: vi.fn() }))
vi.mock("@/features/public-page/invalidate", () => ({ invalidatePublicRestaurant: vi.fn() }))
const requireUser = vi.fn(async () => ({ id: "user-1" }))
vi.mock("@/features/auth/session", () => ({ requireUser }))
const getMyRestaurants = vi.fn()
vi.mock("@/features/restaurants/queries", () => ({ getMyRestaurants }))

const maybeSingle = vi.fn()
const update = vi.fn()
const eq = vi.fn()
const from = vi.fn()
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ from }) }))

const { saveFeedbackAlerts, saveRestaurantSettings } = await import("@/features/settings/actions")

const R = "6f1c0d0e-3b7a-4c1e-9a52-2f0f6c1b9a10"
const member = (role: string) => [{ role, restaurant: { id: R, slug: "cafe" } }]

beforeEach(() => {
  vi.clearAllMocks()
  getMyRestaurants.mockResolvedValue(member("owner"))
  maybeSingle.mockResolvedValue({ data: { restaurant_id: R }, error: null })
  const chain = { eq, select: () => ({ maybeSingle }) }
  eq.mockReturnValue(chain)
  update.mockReturnValue(chain)
  from.mockReturnValue({ update })
})

describe("saveFeedbackAlerts", () => {
  it("writes only the two feedback switches for this restaurant", async () => {
    const result = await saveFeedbackAlerts({ restaurantId: R, feedbackEmail: true, feedbackLowOnly: true })
    expect(result).toEqual({ ok: true, message: "You'll get an email for 1–3 star feedback." })
    expect(from).toHaveBeenCalledWith("restaurant_settings")
    expect(update).toHaveBeenCalledWith({ notification_prefs: { feedbackEmail: true, feedbackLowOnly: true } })
    expect(eq).toHaveBeenCalledWith("restaurant_id", R)
  })

  it("lets managers change it and refuses staff before any database call", async () => {
    getMyRestaurants.mockResolvedValue(member("manager"))
    expect(await saveFeedbackAlerts({ restaurantId: R, feedbackEmail: false, feedbackLowOnly: false })).toEqual({
      ok: true,
      message: "Feedback emails off.",
    })
    from.mockClear()
    getMyRestaurants.mockResolvedValue(member("staff"))
    expect(await saveFeedbackAlerts({ restaurantId: R, feedbackEmail: true, feedbackLowOnly: false })).toMatchObject({
      ok: false,
    })
    expect(from).not.toHaveBeenCalled()
  })

  it("rejects bad input and reports a row it could not change", async () => {
    expect(await saveFeedbackAlerts({ restaurantId: "nope", feedbackEmail: true, feedbackLowOnly: false })).toMatchObject({
      ok: false,
    })
    maybeSingle.mockResolvedValue({ data: null, error: null })
    expect(await saveFeedbackAlerts({ restaurantId: R, feedbackEmail: true, feedbackLowOnly: false })).toMatchObject({
      ok: false,
    })
  })
})

describe("saveRestaurantSettings", () => {
  it("saves the time zone only (feedback emails moved to the Feedback page)", async () => {
    maybeSingle.mockResolvedValue({ data: { id: R }, error: null })
    const result = await saveRestaurantSettings({ restaurantId: R, timezone: "Asia/Karachi" })
    expect(result).toMatchObject({ ok: true })
    expect(from).toHaveBeenCalledTimes(1)
    expect(from).toHaveBeenCalledWith("restaurants")
    expect(update).toHaveBeenCalledWith({ timezone: "Asia/Karachi" })
  })
})
