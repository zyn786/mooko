import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
const refresh = vi.fn()
const updateTag = vi.fn()
vi.mock("next/cache", () => ({ refresh, updateTag, cacheTag: vi.fn(), cacheLife: vi.fn() }))
vi.mock("@/features/public-page/invalidate", () => ({ invalidatePublicRestaurant: vi.fn() }))
const requireUser = vi.fn(async () => ({ id: "user-1" }))
vi.mock("@/features/auth/session", () => ({ requireUser }))
const getMyRestaurants = vi.fn()
vi.mock("@/features/restaurants/queries", () => ({ getMyRestaurants }))
const rpc = vi.fn()
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    rpc,
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { currency: "PKR" } }) }) }) }),
  }),
}))

const { applyMenuImportAction } = await import("@/features/menu-import/actions")

const R = "6f1c0d0e-3b7a-4c1e-9a52-2f0f6c1b9a10"
const member = (role: string) => [{ role, restaurant: { id: R, slug: "cafe" } }]
const input = (items: unknown[]) => ({ restaurantId: R, categories: [{ name: "Tea", items }] })
const it1 = (more: Record<string, unknown> = {}) => ({ name: "Chai", description: "", price: "150.5", variants: [], tags: [], ...more })

beforeEach(() => {
  rpc.mockReset()
  refresh.mockReset()
  getMyRestaurants.mockResolvedValue(member("manager"))
})

describe("applyMenuImportAction", () => {
  it("converts prices to minor units and uses the cheapest size as the item price", async () => {
    rpc.mockResolvedValue({ data: { categories: 1, items: 2 }, error: null })
    const result = await applyMenuImportAction(
      input([
        it1(),
        it1({ name: "Pizza", price: "", variants: [{ label: "L", price: "1,899" }, { label: "S", price: "999" }] }),
      ]),
    )
    expect(result).toMatchObject({ ok: true, message: "Added 2 items to your menu." })
    expect(rpc).toHaveBeenCalledWith("menu_import_apply", {
      p_restaurant: R,
      p_menu: {
        categories: [
          {
            name: "Tea",
            items: [
              { name: "Chai", description: "", price_minor: 15050, variants: [], tags: [] },
              {
                name: "Pizza",
                description: "",
                price_minor: 99900,
                variants: [{ label: "L", price_minor: 189900 }, { label: "S", price_minor: 99900 }],
                tags: [],
              },
            ],
          },
        ],
      },
    })
    expect(refresh).toHaveBeenCalled()
  })

  it("refuses staff and other restaurants before touching the database", async () => {
    getMyRestaurants.mockResolvedValue(member("staff"))
    expect(await applyMenuImportAction(input([it1()]))).toMatchObject({ ok: false })
    getMyRestaurants.mockResolvedValue([])
    expect(await applyMenuImportAction(input([it1()]))).toMatchObject({ ok: false })
    expect(rpc).not.toHaveBeenCalled()
  })

  it("rejects bad prices, single sizes and duplicate size names", async () => {
    expect(await applyMenuImportAction(input([it1({ price: "12.345" })]))).toMatchObject({ ok: false, error: expect.stringMatching(/650/) })
    expect(await applyMenuImportAction(input([it1({ price: "0" })]))).toMatchObject({ ok: false })
    expect(
      await applyMenuImportAction(input([it1({ variants: [{ label: "S", price: "100" }] })])),
    ).toMatchObject({ ok: false, error: expect.stringMatching(/second size/) })
    expect(
      await applyMenuImportAction(input([it1({ variants: [{ label: "S", price: "1" }, { label: "s", price: "2" }] })])),
    ).toMatchObject({ ok: false, error: expect.stringMatching(/different name/) })
    expect(await applyMenuImportAction({ restaurantId: R, categories: [] })).toMatchObject({ ok: false })
    expect(rpc).not.toHaveBeenCalled()
  })

  it("explains database refusals such as the plan limit", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "P0001", message: "plan_limit_reached" } })
    expect(await applyMenuImportAction(input([it1()]))).toMatchObject({
      ok: false,
      error: expect.stringMatching(/plan allows/),
    })
  })
})
