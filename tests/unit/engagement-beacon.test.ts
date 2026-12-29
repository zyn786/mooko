import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
const tasks: (() => unknown)[] = []
vi.mock("next/server", async (orig) => ({ ...(await orig<typeof import("next/server")>()), after: (fn: () => unknown) => void tasks.push(fn) }))
const recordEvent = vi.fn()
vi.mock("@/features/engagement/record", () => ({
  EVENT_TYPES: ["profile_view", "menu_view", "wifi_reveal", "review_click", "social_click", "contact_click", "directions_click"],
  recordEvent,
  visitorSessionHash: async () => "session",
}))
vi.mock("@/lib/security/origin", () => ({ isSameOrigin: () => true }))
const recordVisit = vi.fn(async () => true)
const isCustomersEnabled = vi.fn(() => true)
vi.mock("@/lib/engines/identity", () => ({ recordVisit, isCustomersEnabled }))
const isAnalyticsEnabled = vi.fn(() => true)
vi.mock("@/lib/engines/analytics", () => ({ isAnalyticsEnabled }))
const rateLimit = vi.fn(async () => true)
vi.mock("@/lib/security/rate-limit", () => ({ rateLimit }))
vi.mock("@/lib/security/request", () => ({ getClientIp: async () => "203.0.113.9", hashIdentifier: (v: string) => `h:${v}` }))

const { POST } = await import("@/app/api/events/route")

const R = "6f1c0d0e-3b7a-4c1e-9a52-2f0f6c1b9a10"
const post = async (type: string) => {
  const res = await POST(
    new Request("https://www.mooko.app/api/events", { method: "POST", body: JSON.stringify({ restaurantId: R, type }) }) as never,
  )
  for (const t of tasks.splice(0)) await t()
  return res
}

beforeEach(() => {
  vi.clearAllMocks()
  isAnalyticsEnabled.mockReturnValue(true)
  isCustomersEnabled.mockReturnValue(true)
  rateLimit.mockResolvedValue(true)
})

describe("engagement beacon and V2 visits", () => {
  it("records a guest visit on a page view when analytics and profiles are on", async () => {
    expect((await post("profile_view")).status).toBe(204)
    expect(recordEvent).toHaveBeenCalledWith(R, "profile_view", "session")
    expect(recordVisit).toHaveBeenCalledWith(R, "page")
  })

  it("doesn't count clicks as visits", async () => {
    await post("review_click")
    expect(recordVisit).not.toHaveBeenCalled()
  })

  it("leaves V1 unchanged while the flags are off", async () => {
    isAnalyticsEnabled.mockReturnValue(false)
    await post("menu_view")
    isAnalyticsEnabled.mockReturnValue(true)
    isCustomersEnabled.mockReturnValue(false)
    await post("menu_view")
    expect(recordEvent).toHaveBeenCalledTimes(2)
    expect(recordVisit).not.toHaveBeenCalled()
  })

  it("drops beacons over the per-visitor limit but still answers 204", async () => {
    rateLimit.mockResolvedValue(false)
    expect((await post("profile_view")).status).toBe(204)
    expect(rateLimit).toHaveBeenCalledWith(`events:h:203.0.113.9:${R}`, 120, 3600)
    expect(recordEvent).not.toHaveBeenCalled()
    expect(recordVisit).not.toHaveBeenCalled()
  })
})
