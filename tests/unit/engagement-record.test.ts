import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
// Many guests on one mobile carrier or Wi-Fi: same address, same phone model.
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": "203.0.113.9", "user-agent": "Android 10; K" }),
}))
// Counts like the database does, without the clock.
const hits = new Map<string, number>()
vi.mock("@/lib/security/rate-limit", () => ({
  rateLimit: async (bucket: string, limit: number) => {
    hits.set(bucket, (hits.get(bucket) ?? 0) + 1)
    return hits.get(bucket)! <= limit
  },
}))
vi.mock("@/lib/subscriptions/entitlement", () => ({ getEntitlement: async () => "active" }))
const saved: string[] = []
const restaurants = { select: () => restaurants, eq: () => restaurants, maybeSingle: async () => ({ data: { id: "found" } }) }
const events = {
  insert: async (row: { restaurant_id: string }) => {
    saved.push(row.restaurant_id)
    return { error: null }
  },
}
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({ from: (table: string) => (table === "restaurants" ? restaurants : events) }),
}))

const { recordEvent } = await import("@/features/engagement/record")

const A = "6f1c0d0e-3b7a-4c1e-9a52-2f0f6c1b9a10"
const B = "0b0e7a52-54c5-4a5e-8a0f-0d4b4f0d7c11"

beforeEach(() => {
  hits.clear()
  saved.length = 0
})

describe("burst limit on recorded events", () => {
  it("stops a burst of more than 60 a minute at one café", async () => {
    for (let i = 1; i <= 61; i++) await recordEvent(A, "profile_view")
    expect(saved).toHaveLength(60)
  })

  it("doesn't let a rush at one café hide the guests of another", async () => {
    for (let i = 1; i <= 61; i++) await recordEvent(A, "profile_view")
    await recordEvent(B, "profile_view")
    expect(saved).toContain(B)
  })
})
