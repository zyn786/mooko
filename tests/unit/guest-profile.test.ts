import { beforeEach, describe, expect, it, vi } from "vitest"
import { profileTips, setupSteps, type TipCard } from "@/features/customers/profile-view"

vi.mock("server-only", () => ({}))
vi.mock("next/cache", () => ({ cacheTag: vi.fn(), cacheLife: vi.fn() }))
let ledger: { data: unknown[] | null; error: { message: string } | null }
const asked: unknown[][] = []
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: () => {
      const query = {
        select: () => query,
        eq: (...args: unknown[]) => (asked.push(args), query),
        in: () => query,
        order: () => query,
        limit: async () => ledger,
      }
      return query
    },
  }),
}))
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }))
vi.mock("@/lib/qr", () => ({ qrSvgDataUrl: vi.fn() }))
const isCustomersEnabled = vi.fn(() => true)
vi.mock("@/lib/engines/identity", () => ({ isCustomersEnabled }))
const getPublicRestaurant = vi.fn()
vi.mock("@/features/public-page/queries", () => ({ getPublicRestaurant }))
const getPublicMenu = vi.fn()
vi.mock("@/features/menu/queries", () => ({ getPublicMenu }))

const { getActivity } = await import("@/lib/engines/loyalty")
const { savedDishesAction } = await import("@/features/menu/saved-dishes")

const card = (over: Partial<TipCard> & { stamps?: number; rewards?: number } = {}): TipCard => ({
  name: "Praha",
  offer: { stampsRequired: 8, rewardLabel: "Free cappuccino" },
  birthdayPerk: null,
  snapshot: { stamps: over.stamps ?? 6, completedCount: 0, rewards: over.rewards ?? 0, reward: over.rewards ? "Free cappuccino" : undefined, verified: true },
  ...(over.name ? { name: over.name } : {}),
  ...(over.offer !== undefined ? { offer: over.offer } : {}),
  ...(over.birthdayPerk ? { birthdayPerk: over.birthdayPerk } : {}),
})
const person = { name: "Sara Khan", email: null, birthMonth: null, birthDay: null, verifiedAt: null }

describe("profile setup", () => {
  it("lists what is filled in and what is not", () => {
    expect(setupSteps(person, true).map((s) => [s.key, s.done])).toEqual([["name", true], ["email", false], ["birthday", false], ["whatsapp", false]])
  })
  it("leaves WhatsApp out while guests can't confirm a number", () => {
    expect(setupSteps(person, false).map((s) => s.key)).toEqual(["name", "email", "birthday"])
    expect(setupSteps({ ...person, verifiedAt: "2026-12-30" }, false).map((s) => s.key)).toContain("whatsapp")
  })
})

describe("Mooko's tips", () => {
  it("starts with a ready reward, then the closest card", () => {
    const tips = profileTips([card({ name: "Far", stamps: 1 }), card({ name: "Near", stamps: 7 }), card({ name: "Ready", rewards: 1 })], { toVerify: false, hasBirthday: true })
    expect(tips).toEqual(["Your free cappuccino is ready at Ready", "1 more to your free cappuccino at Near", "7 more to your free cappuccino at Far"])
  })
  it("asks for WhatsApp and a birthday only when they bring something", () => {
    expect(profileTips([card({ birthdayPerk: "Free pastry" })], { toVerify: true, hasBirthday: false }).slice(1)).toEqual([
      "Confirm WhatsApp to keep your stamps if you change phones",
      "Add your birthday. Praha has a birthday treat: Free pastry",
    ])
    expect(profileTips([card()], { toVerify: false, hasBirthday: false })).toHaveLength(1)
  })
  it("skips paused cards and always has something to say", () => {
    expect(profileTips([card({ offer: null })], { toVerify: false, hasBirthday: true })).toEqual(["Ask for a stamp card on your next café visit"])
  })
})

describe("recent activity", () => {
  const row = (over: object) => ({ id: "1", restaurant_id: "r1", kind: "stamp_earned", idempotency_key: "k", stamps_after: 3, created_at: "2026-12-30T10:00:00Z", reward: null, ...over })
  beforeEach(() => {
    asked.length = 0
  })
  it("reads only this guest's ledger, without stamps taken back", async () => {
    ledger = {
      data: [
        row({ id: "4", kind: "reward_redeemed", stamps_after: null, reward: { label: "Free espresso" } }),
        row({ id: "3", kind: "stamp_reversed", idempotency_key: "order:9:void" }),
        row({ id: "2", idempotency_key: "order:9" }),
        row({ id: "1" }),
      ],
      error: null,
    }
    expect(await getActivity("c1")).toEqual([
      { id: "4", restaurantId: "r1", at: "2026-12-30T10:00:00Z", kind: "reward", label: "Free espresso" },
      { id: "1", restaurantId: "r1", at: "2026-12-30T10:00:00Z", kind: "stamp", number: 3 },
    ])
    expect(asked).toContainEqual(["customer_id", "c1"])
  })
  it("leaves the page working when the ledger can't be read", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    ledger = { data: null, error: { message: "down" } }
    expect(await getActivity("c1")).toEqual([])
  })
})

describe("saved dishes", () => {
  const dish = (id: string) => ({ id, name: `Dish ${id}`, imageUrl: null, priceMinor: 65000, regularPriceMinor: null, currency: "PKR", isAvailable: true, variants: [] })
  beforeEach(() => {
    isCustomersEnabled.mockReturnValue(true)
    getPublicRestaurant.mockImplementation(async (slug: string) =>
      slug === "praha" ? { kind: "active", restaurant: { id: "r1", slug, name: "Praha", sections: { menu: true } } } : { kind: "missing" },
    )
    getPublicMenu.mockResolvedValue({ id: "m", categories: [{ items: [dish("a"), dish("b")] }] })
  })
  it("returns only dishes that are still on a public menu", async () => {
    const result = await savedDishesAction({ cafes: [{ slug: "praha", ids: ["b", "gone"] }, { slug: "closed", ids: ["x"] }] })
    expect(result.ok && result.data?.map((c) => [c.slug, c.dishes.map((d) => d.id)])).toEqual([["praha", ["b"]]])
  })
  it("refuses while profiles are off, and bad input", async () => {
    expect((await savedDishesAction({ cafes: "x" })).ok).toBe(false)
    isCustomersEnabled.mockReturnValue(false)
    expect((await savedDishesAction({ cafes: [] })).ok).toBe(false)
  })
})
