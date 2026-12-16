import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
vi.mock("next/cache", () => ({ refresh: vi.fn(), updateTag: vi.fn() }))
vi.mock("@/features/super-admin/guard", () => ({ requireAdminAal2: async () => true }))
vi.mock("@/features/marketing/queries", () => ({ PLANS_TAG: "plans" }))
vi.mock("@/features/public-page/invalidate", () => ({ invalidatePublicRestaurant: vi.fn() }))
vi.mock("@/features/team/accounts", () => ({ ensureAccountForEmail: vi.fn() }))
vi.mock("@/features/team/emails", () => ({ inviteEmail: vi.fn() }))
vi.mock("@/lib/email", () => ({ sendEmail: vi.fn() }))
vi.mock("@/config/env", () => ({ appUrl: () => "https://mooko.test" }))

const stored = { limits: { branches: 1, menu_items: 50, tables: 15, broadcasts_per_month: 2, future_key: 7 } as Record<string, number> }
const update = vi.fn((values: unknown) => ({ eq: async () => ({ error: null, values }) }))
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: stored, error: null }) }) }),
      update,
      insert: vi.fn(async () => ({ error: null })),
    }),
  }),
}))

const { savePlan } = await import("@/features/super-admin/actions")

const PLAN = "6f1c0d0e-3b7a-4c1e-9a52-2f0f6c1b9a10"
const base = {
  id: PLAN,
  slug: "starter",
  name: "Starter",
  description: "",
  price: "2500",
  priceYearly: "",
  billingPeriod: "monthly",
  limits: { branches: "2", menu_items: "", access_points: "5", team_members: "5" },
  features: "",
  isActive: true,
  sortOrder: "10",
}

beforeEach(() => vi.clearAllMocks())

describe("Super Admin plan save (limits)", () => {
  it("keeps limits the form didn't show (V2 keys while their feature is off)", async () => {
    expect(await savePlan(base)).toMatchObject({ ok: true })
    const values = update.mock.calls[0]![0] as { limits: Record<string, number> }
    // menu_items blank = unlimited (removed); hidden keys kept.
    expect(values.limits).toEqual({ branches: 2, access_points: 5, team_members: 5, tables: 15, broadcasts_per_month: 2, future_key: 7 })
  })

  it("replaces or clears V2 limits the form showed", async () => {
    await savePlan({ ...base, v2Limits: { tables: "", broadcasts_per_month: "8" } })
    const values = update.mock.calls[0]![0] as { limits: Record<string, number> }
    expect(values.limits.tables).toBeUndefined()
    expect(values.limits.broadcasts_per_month).toBe(8)
    expect(values.limits.future_key).toBe(7)
  })
})
