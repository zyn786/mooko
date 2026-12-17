import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
const refresh = vi.fn()
vi.mock("next/cache", () => ({ refresh, updateTag: vi.fn(), cacheTag: vi.fn(), cacheLife: vi.fn() }))
const invalidatePublicRestaurant = vi.fn()
vi.mock("@/features/public-page/invalidate", () => ({ invalidatePublicRestaurant }))
const requireUser = vi.fn(async () => ({ id: "user-1" }))
vi.mock("@/features/auth/session", () => ({ requireUser }))
const getMyRestaurants = vi.fn()
vi.mock("@/features/restaurants/queries", () => ({ getMyRestaurants }))
const rpc = vi.fn()
const from = vi.fn()
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc, from }) }))

const { setCategoryAvailability } = await import("@/features/menu/actions")

const R = "6f1c0d0e-3b7a-4c1e-9a52-2f0f6c1b9a10"
const OTHER = "0b7f3c2a-1d4e-4f5a-8b6c-7d8e9f0a1b2c"
const CAT = "3a2b1c0d-9e8f-4a7b-8c6d-5e4f3a2b1c0d"
const I1 = "11111111-1111-4111-8111-111111111111"
const I2 = "22222222-2222-4222-8222-222222222222"
const member = (role: string, id = R) => [{ role, restaurant: { id, slug: "cafe" } }]

beforeEach(() => {
  rpc.mockReset()
  from.mockReset()
  refresh.mockReset()
  invalidatePublicRestaurant.mockReset()
  getMyRestaurants.mockResolvedValue(member("owner"))
})

describe("setCategoryAvailability", () => {
  it("marks one category of one restaurant sold out in a single RPC and returns the changed ids", async () => {
    rpc.mockResolvedValue({ data: [I1, I2], error: null })
    const result = await setCategoryAvailability({ restaurantId: R, categoryId: CAT, value: false })
    expect(result).toEqual({ ok: true, data: { itemIds: [I1, I2] }, message: "2 items marked sold out." })
    expect(rpc).toHaveBeenCalledOnce()
    expect(rpc).toHaveBeenCalledWith("set_menu_category_availability", {
      p_restaurant: R,
      p_category: CAT,
      p_available: false,
    })
    // No direct table writes: the RPC is the only path.
    expect(from).not.toHaveBeenCalled()
    expect(invalidatePublicRestaurant).toHaveBeenCalledWith(R, ["cafe"])
  })

  it("undo passes exactly the changed ids back", async () => {
    rpc.mockResolvedValue({ data: [I1], error: null })
    const result = await setCategoryAvailability({ restaurantId: R, categoryId: CAT, value: true, itemIds: [I1] })
    expect(result).toMatchObject({ ok: true, data: { itemIds: [I1] }, message: "1 item back on the menu." })
    expect(rpc).toHaveBeenCalledWith("set_menu_category_availability", {
      p_restaurant: R,
      p_category: CAT,
      p_available: true,
      p_items: [I1],
    })
  })

  it("lets staff use it, like a single item's switch", async () => {
    getMyRestaurants.mockResolvedValue(member("staff"))
    rpc.mockResolvedValue({ data: [I1], error: null })
    expect(await setCategoryAvailability({ restaurantId: R, categoryId: CAT, value: false })).toMatchObject({ ok: true })
  })

  it("refuses a restaurant the caller is not a member of, before any database call", async () => {
    getMyRestaurants.mockResolvedValue(member("owner", OTHER))
    const result = await setCategoryAvailability({ restaurantId: R, categoryId: CAT, value: false })
    expect(result).toMatchObject({ ok: false })
    expect(rpc).not.toHaveBeenCalled()
  })

  it("does not invalidate the public page when nothing changed", async () => {
    rpc.mockResolvedValue({ data: [], error: null })
    const result = await setCategoryAvailability({ restaurantId: R, categoryId: CAT, value: false })
    expect(result).toMatchObject({ ok: true, data: { itemIds: [] } })
    expect(invalidatePublicRestaurant).not.toHaveBeenCalled()
  })

  it("rejects bad input and surfaces a database refusal", async () => {
    expect(await setCategoryAvailability({ restaurantId: R, categoryId: "nope", value: false })).toMatchObject({ ok: false })
    expect(await setCategoryAvailability({ restaurantId: R, categoryId: CAT, value: true, itemIds: [] })).toMatchObject({
      ok: false,
    })
    expect(rpc).not.toHaveBeenCalled()
    rpc.mockResolvedValue({ data: null, error: { code: "42501", message: "not_authorized" } })
    expect(await setCategoryAvailability({ restaurantId: R, categoryId: CAT, value: false })).toMatchObject({ ok: false })
  })
})
