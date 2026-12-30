import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
vi.mock("next/cache", () => ({ revalidateTag: () => {} }))
vi.mock("next/server", async (orig) => ({ ...(await orig<typeof import("next/server")>()), after: () => {} }))

// One browser = one cookie jar. Everyone below is on the café's Wi-Fi with the same phone model.
type Cookie = { value: string; options: Record<string, unknown> }
type Jar = Map<string, Cookie>
let jar: Jar
let address = "203.0.113.9"
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": address, "user-agent": "Android 10; K" }),
  cookies: async () => ({
    get: (name: string) => jar.get(name),
    set: (name: string, value: string, options: Record<string, unknown>) => void jar.set(name, { value, options }),
  }),
}))

// Counts like the database does, without the clock.
const hits = new Map<string, number>()
vi.mock("@/lib/security/rate-limit", () => ({
  rateLimit: async (bucket: string, limit: number) => {
    hits.set(bucket, (hits.get(bucket) ?? 0) + 1)
    return hits.get(bucket)! <= limit
  },
}))
// No such restaurant: an allowed request gets past the limits and stops at the next check.
const query = { select: () => query, eq: () => query, is: () => query, maybeSingle: async () => ({ data: null }) }
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ from: () => query }) }))
vi.mock("@/lib/subscriptions/entitlement", () => ({ getEntitlement: async () => "active" }))
vi.mock("@/lib/supabase/options", () => ({ sessionCookieOptions: { secure: true } }))
vi.mock("@/lib/security/origin", () => ({ isSameOrigin: () => true }))
vi.mock("@/lib/security/turnstile", () => ({ CAPTCHA_FAILED: "captcha", verifyTurnstile: async () => "ok" }))
vi.mock("@/features/feedback/notify", () => ({ notifyNewFeedback: () => {} }))

const { POST } = await import("@/app/api/wifi/route")
const { submitFeedback } = await import("@/features/feedback/public-actions")

const R = "6f1c0d0e-3b7a-4c1e-9a52-2f0f6c1b9a10"
const wifi = async (restaurantId = R) =>
  (await POST(new Request("https://www.mooko.app/api/wifi", { method: "POST", body: JSON.stringify({ restaurantId }) }) as never)).status
const feedback = async () => {
  const result = await submitFeedback({ restaurantId: R, overall: 5, food: 0, service: 0, atmosphere: 0, message: "", contactName: "", contactPhone: "", contactEmail: "", website: "" })
  return result.ok ? "sent" : result.error
}
const FULL = "You've sent several messages already. Please try again later."
const newBrowser = () => (jar = new Map())

beforeEach(() => {
  hits.clear()
  address = "203.0.113.9"
  newBrowser()
})

describe("guest limits on a shared café Wi-Fi", () => {
  it("lets a sixth guest send feedback from the same address and phone model", async () => {
    for (let guest = 1; guest <= 6; guest++) {
      newBrowser()
      expect(await feedback()).not.toBe(FULL)
    }
  })

  it("stops one browser after 5 feedback messages", async () => {
    for (let i = 1; i <= 5; i++) expect(await feedback()).not.toBe(FULL)
    expect(await feedback()).toBe(FULL)
  })

  it("stops a script that drops its cookie after 30 feedback messages from one address", async () => {
    for (let i = 1; i <= 30; i++) {
      newBrowser()
      expect(await feedback()).not.toBe(FULL)
    }
    newBrowser()
    expect(await feedback()).toBe(FULL)
  })

  it("shows the Wi-Fi password to a 21st guest at the same address", async () => {
    for (let guest = 1; guest <= 21; guest++) {
      newBrowser()
      expect(await wifi()).not.toBe(429)
    }
  })

  it("stops one browser after 20 Wi-Fi requests, for that restaurant only", async () => {
    for (let i = 1; i <= 20; i++) expect(await wifi()).not.toBe(429)
    expect(await wifi()).toBe(429)
    expect(await wifi("0b0e7a52-54c5-4a5e-8a0f-0d4b4f0d7c11")).not.toBe(429)
  })

  it("stops a script that drops its cookie after 300 Wi-Fi requests from one address", async () => {
    for (let i = 1; i <= 300; i++) {
      newBrowser()
      expect(await wifi()).not.toBe(429)
    }
    newBrowser()
    expect(await wifi()).toBe(429)
    address = "198.51.100.4"
    expect(await wifi()).not.toBe(429)
  })

  it("does not let a blocked browser use up the address's share", async () => {
    for (let i = 1; i <= 400; i++) await wifi()
    newBrowser()
    expect(await wifi()).not.toBe(429)
  })

  it("keeps a random httpOnly cookie for one hour and replaces a made-up one", async () => {
    await wifi()
    const [name, cookie] = [...jar][0]!
    expect(cookie.value).toMatch(/^[0-9a-f-]{36}$/)
    expect(cookie.options).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/", maxAge: 3600 })
    jar.set(name, { value: "x".repeat(5000), options: {} })
    await wifi()
    expect(jar.get(name)!.value).toMatch(/^[0-9a-f-]{36}$/)
    expect([...hits.keys()].join()).not.toContain(cookie.value)
  })
})
