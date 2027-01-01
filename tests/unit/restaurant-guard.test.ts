import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
const requireUser = vi.fn()
vi.mock("@/features/auth/session", () => ({ requireUser }))
const getMyRestaurants = vi.fn()
vi.mock("@/features/restaurants/queries", () => ({ getMyRestaurants }))

const { requireAnyManager, requireManagerOf } = await import("@/features/restaurants/guard")

const user = { id: "u1", email: "a@example.test", aal: "aal1" }
const member = (role: string, id: string) => ({ memberId: `m-${id}`, role, restaurant: { id, slug: id } })

beforeEach(() => {
  requireUser.mockReset().mockResolvedValue(user)
  getMyRestaurants.mockReset().mockResolvedValue([])
})

describe("requireManagerOf", () => {
  it.each(["owner", "manager"])("lets the %s in", async (role) => {
    getMyRestaurants.mockResolvedValue([member(role, "r1")])
    expect(await requireManagerOf("r1")).toEqual({ user, membership: member(role, "r1") })
    expect(getMyRestaurants).toHaveBeenCalledWith("u1")
  })

  it("refuses staff, strangers and owners of another restaurant", async () => {
    getMyRestaurants.mockResolvedValue([member("staff", "r1"), member("owner", "r2")])
    expect(await requireManagerOf("r1")).toBeNull()
    expect(await requireManagerOf("r3")).toBeNull()
  })

  it("stops when nobody is signed in, and passes on where to return to", async () => {
    requireUser.mockRejectedValue(new Error("redirect"))
    await expect(requireManagerOf("r1", "/onboarding")).rejects.toThrow("redirect")
    expect(requireUser).toHaveBeenCalledWith("/onboarding")
    expect(getMyRestaurants).not.toHaveBeenCalled()
  })
})

describe("requireAnyManager", () => {
  it("needs an owner or manager role somewhere", async () => {
    getMyRestaurants.mockResolvedValue([member("staff", "r1")])
    expect(await requireAnyManager()).toBeNull()
    getMyRestaurants.mockResolvedValue([member("staff", "r1"), member("manager", "r2")])
    expect(await requireAnyManager()).toEqual(user)
  })
})
