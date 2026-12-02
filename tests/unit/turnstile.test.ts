import { afterEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

const { verifyTurnstile } = await import("@/lib/security/turnstile")

const okFetch = (body: unknown, status = 200) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch

describe("verifyTurnstile", () => {
  afterEach(() => {
    delete process.env.TURNSTILE_SECRET_KEY
  })

  it("is disabled when no secret is configured (forms keep working)", async () => {
    expect(await verifyTurnstile("anything", null, okFetch({ success: false }))).toBe("disabled")
  })

  it("passes a valid token and sends secret + token + IP to Cloudflare", async () => {
    process.env.TURNSTILE_SECRET_KEY = "test-secret"
    const f = okFetch({ success: true })
    expect(await verifyTurnstile("tok", "1.2.3.4", f)).toBe("ok")
    const [url, init] = (f as unknown as ReturnType<typeof vi.fn>).mock.calls[0]!
    expect(url).toContain("challenges.cloudflare.com/turnstile/v0/siteverify")
    const body = (init as RequestInit).body as URLSearchParams
    expect(body.get("secret")).toBe("test-secret")
    expect(body.get("response")).toBe("tok")
    expect(body.get("remoteip")).toBe("1.2.3.4")
  })

  it("fails closed: missing token, rejected token, HTTP error or network error", async () => {
    process.env.TURNSTILE_SECRET_KEY = "test-secret"
    expect(await verifyTurnstile("", null, okFetch({ success: true }))).toBe("failed")
    expect(await verifyTurnstile("x".repeat(3000), null, okFetch({ success: true }))).toBe("failed")
    expect(await verifyTurnstile("tok", null, okFetch({ success: false }))).toBe("failed")
    expect(await verifyTurnstile("tok", null, okFetch({ success: true }, 500))).toBe("failed")
    const boom = vi.fn(async () => {
      throw new Error("network down")
    }) as unknown as typeof fetch
    vi.spyOn(console, "error").mockImplementation(() => undefined)
    expect(await verifyTurnstile("tok", null, boom)).toBe("failed")
  })
})
