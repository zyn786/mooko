import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

const { isTestAddress, sendEmail } = await import("@/lib/email")
const { billingEmailHtml, billingEmailSubject } = await import("@/features/subscriptions/email-templates")

const message = { to: "owner@example.com", subject: "Hello", html: "<p>Hi</p>", text: "Hi" }

describe("sendEmail (Resend)", () => {
  const fetchMock = vi.fn()
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock)
    vi.spyOn(console, "error").mockImplementation(() => undefined)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
    fetchMock.mockReset()
  })

  it("is off without an API key (callers fall back, nothing pretends to send)", async () => {
    vi.stubEnv("RESEND_API_KEY", "")
    expect(await sendEmail(message)).toEqual({ sent: false })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("never sends to test fixture addresses", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test")
    expect(await sendEmail({ ...message, to: "e2e-owner@test.mooko.app" })).toEqual({ sent: false })
    expect(await sendEmail({ ...message, to: "x@T.MOOKO " })).toEqual({ sent: false })
    expect(fetchMock).not.toHaveBeenCalled()
    expect(isTestAddress("someone@mooko.app")).toBe(false)
  })

  it("posts one message to Resend with the configured sender", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test")
    vi.stubEnv("RESEND_FROM_EMAIL", "Mooko <billing@mooko.app>")
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }))
    expect(await sendEmail(message)).toEqual({ sent: true })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]!
    expect(url).toBe("https://api.resend.com/emails")
    expect(init.headers.Authorization).toBe("Bearer re_test")
    expect(JSON.parse(init.body)).toEqual({
      from: "Mooko <billing@mooko.app>",
      to: ["owner@example.com"],
      subject: "Hello",
      html: "<p>Hi</p>",
      text: "Hi",
    })
    expect(init.signal).toBeInstanceOf(AbortSignal)
  })

  it("reports failure on a Resend error or network error instead of throwing", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test")
    fetchMock.mockResolvedValueOnce(new Response("bad", { status: 422 }))
    expect(await sendEmail(message)).toEqual({ sent: false })
    fetchMock.mockRejectedValueOnce(new Error("offline"))
    expect(await sendEmail(message)).toEqual({ sent: false })
  })
})

describe("billing email templates", () => {
  const kinds = [
    { kind: "trial_reminder", days: 3, endsAt: new Date("2026-12-10"), name: "Chai Spot" },
    { kind: "trial_expired", name: "Chai Spot" },
    { kind: "paid_reminder", days: 7, endsAt: new Date("2026-12-10"), name: "Chai Spot" },
    { kind: "subscription_expired", name: "Chai Spot" },
    { kind: "payment_submitted", ref: "TX-1", amount: "PKR 1,499", name: "Chai Spot" },
    { kind: "payment_approved", plan: "Starter", name: "Chai Spot" },
    { kind: "payment_rejected", reason: "Reference not found", name: "Chai Spot" },
    { kind: "subscription_activated", plan: "Growth", until: new Date("2027-01-05"), name: "Chai Spot" },
    { kind: "subscription_renewed", plan: "Growth", until: new Date("2027-01-05"), name: "Chai Spot" },
    { kind: "admin_payment_submitted", paymentId: "p1", ref: "TX-1", amount: "PKR 1,499", plan: "Starter", name: "Chai Spot" },
  ] as const

  it.each(kinds)("$kind has a subject and a complete HTML body", (e) => {
    expect(billingEmailSubject(e).trim().length).toBeGreaterThan(5)
    const html = billingEmailHtml(e)
    expect(html).toMatch(/^<!doctype html>/i)
    expect(html).toContain("</html>")
    expect(html).not.toMatch(/undefined|NaN|\[object Object\]/)
  })

  it("escapes restaurant names and reasons (no HTML injection)", () => {
    const html = billingEmailHtml({ kind: "payment_rejected", reason: `<img src=x onerror=alert(1)>`, name: `<b>"Evil"</b>` })
    expect(html).not.toContain("<img src=x")
    expect(html).not.toContain("<b>")
    expect(html).toContain("&lt;img src=x onerror=alert(1)&gt;")
  })
})
