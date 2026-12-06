import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
// Production mode: the limiter fails closed unless told otherwise.
vi.mock("@/config/server-env", () => ({ isProduction: true }))

const rpc = vi.fn()
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ rpc }) }))

const { rateLimit } = await import("@/lib/security/rate-limit")

describe("rateLimit", () => {
  beforeEach(() => {
    rpc.mockReset()
    vi.spyOn(console, "error").mockImplementation(() => {})
  })

  it("passes the bucket through and returns the database verdict", async () => {
    rpc.mockResolvedValueOnce({ data: true, error: null })
    expect(await rateLimit("scan:abc", 120, 60)).toBe(true)
    expect(rpc).toHaveBeenCalledWith("rate_limit_hit", { p_bucket: "scan:abc", p_limit: 120, p_window_seconds: 60 })

    rpc.mockResolvedValueOnce({ data: false, error: null })
    expect(await rateLimit("scan:abc", 120, 60)).toBe(false)
  })

  it("fails closed in production when the limiter errors", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { message: "boom" } })
    expect(await rateLimit("feedback-ip:x", 30, 3600)).toBe(false)
  })

  it("fails open when asked (read-only paths like QR scans)", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { message: "boom" } })
    expect(await rateLimit("scan:x", 120, 60, { failOpen: true })).toBe(true)
  })

  it("failOpen never overrides a real 'over the limit' answer", async () => {
    rpc.mockResolvedValueOnce({ data: false, error: null })
    expect(await rateLimit("scan:x", 120, 60, { failOpen: true })).toBe(false)
  })
})
