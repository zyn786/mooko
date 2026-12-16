import { readFileSync } from "node:fs"
import { join } from "node:path"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

const { sendMail, getEmailProvider } = await import("@/lib/mailer")
const { resendProvider } = await import("@/lib/mailer/resend")
const { renderEmail } = await import("@/lib/mailer/layout")
const { authSignInEmail, staffLockedEmail, weekChange, weeklyDigestEmail, welcomeEmail } = await import(
  "@/lib/mailer/templates"
)
import type { EmailProvider } from "@/lib/mailer/types"

const email = { to: "owner@example.com", subject: "Hi", html: "<p>Hi</p>", text: "Hi" }

describe("sendMail", () => {
  afterEach(() => vi.unstubAllEnvs())

  it("is off without a provider (no RESEND_API_KEY)", async () => {
    vi.stubEnv("RESEND_API_KEY", "")
    expect(getEmailProvider()).toBeNull()
    expect(await sendMail(email)).toEqual({ sent: false, reason: "not_configured" })
  })

  it("goes through any provider behind the interface, with the configured sender", async () => {
    vi.stubEnv("RESEND_FROM_EMAIL", "Mooko <alerts@mooko.app>")
    const send = vi.fn<EmailProvider["send"]>(async () => ({ sent: true, providerId: "m1" }))
    const result = await sendMail({ ...email, idempotencyKey: "evt:welcome" }, { name: "fake", send })
    expect(result).toEqual({ sent: true, providerId: "m1" })
    expect(send).toHaveBeenCalledWith({ ...email, idempotencyKey: "evt:welcome", from: "Mooko <alerts@mooko.app>" })
  })

  it("never sends to test fixture addresses", async () => {
    const send = vi.fn<EmailProvider["send"]>()
    expect(await sendMail({ ...email, to: "x@t.mooko" }, { name: "fake", send })).toEqual({
      sent: false,
      reason: "test_address",
    })
    expect(send).not.toHaveBeenCalled()
  })
})

describe("Resend provider", () => {
  const fetchMock = vi.fn()
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock)
    vi.spyOn(console, "error").mockImplementation(() => undefined)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    fetchMock.mockReset()
  })

  it("sends the idempotency key as a header and returns the message id", async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ id: "re_123" }), { status: 200 }))
    const result = await resendProvider("re_key").send({
      ...email,
      from: "Mooko <hello@mooko.app>",
      idempotencyKey: "evt-1:staff_locked",
      replyTo: "support@mooko.app",
    })
    expect(result).toEqual({ sent: true, providerId: "re_123" })
    const [, init] = fetchMock.mock.calls[0]!
    expect(init.headers["Idempotency-Key"]).toBe("evt-1:staff_locked")
    expect(JSON.parse(init.body)).toMatchObject({ reply_to: "support@mooko.app", to: ["owner@example.com"] })
  })

  it("leaves optional fields out of the request when not given", async () => {
    fetchMock.mockResolvedValueOnce(new Response("{}", { status: 200 }))
    expect(await resendProvider("re_key").send({ ...email, from: "a@b.c" })).toEqual({ sent: true, providerId: null })
    const [, init] = fetchMock.mock.calls[0]!
    expect(init.headers["Idempotency-Key"]).toBeUndefined()
    expect(JSON.parse(init.body)).not.toHaveProperty("reply_to")
  })

  it("reports rejected and unreachable without throwing", async () => {
    fetchMock.mockResolvedValueOnce(new Response("bad", { status: 422 }))
    expect(await resendProvider("k").send({ ...email, from: "a@b.c" })).toEqual({ sent: false, reason: "rejected" })
    fetchMock.mockRejectedValueOnce(new Error("offline"))
    expect(await resendProvider("k").send({ ...email, from: "a@b.c" })).toEqual({ sent: false, reason: "unreachable" })
  })
})

describe("email layout", () => {
  it("escapes every value in HTML and keeps a plain-text twin", () => {
    const { html, text } = renderEmail({
      preheader: "<b>pre</b>",
      title: `<script>alert(1)</script>`,
      blocks: [
        { kind: "text", text: `Tom & "Jerry" <img src=x>` },
        { kind: "rows", rows: [["<k>", "<v>"]] },
        { kind: "button", label: "<Go>", href: "https://www.mooko.app/a?b=1&c=2" },
      ],
      footer: "<footer>",
    })
    expect(html).not.toMatch(/<script>|<img src=x>|<b>pre|<k>|<Go>|<footer>/)
    expect(html).toContain("Tom &amp; &quot;Jerry&quot; &lt;img src=x&gt;")
    expect(html).toContain('href="https://www.mooko.app/a?b=1&amp;c=2"')
    expect(text).toContain(`Tom & "Jerry" <img src=x>`)
    expect(text).toContain("<Go>: https://www.mooko.app/a?b=1&c=2")
  })

  it("refuses links that are not https (javascript:, data:, plain http)", () => {
    for (const href of ["javascript:alert(1)", "data:text/html,x", "http://evil.example", "https://x.y/\" onclick=\"a"]) {
      expect(() =>
        renderEmail({ preheader: "", title: "t", blocks: [{ kind: "button", label: "x", href }], footer: "" }),
      ).toThrow(/https/)
    }
  })
})

describe("V2 templates", () => {
  it("welcome names the restaurant and links to the dashboard", () => {
    const e = welcomeEmail({ ownerName: null, restaurantName: "Chai <Spot>" })
    expect(e.subject).toBe("Welcome to Mooko, Chai <Spot> is set up")
    expect(e.html).toContain("Chai &lt;Spot&gt;")
    expect(e.text).toContain("/dashboard")
    expect(e.html).toContain("<h1")
  })

  it("staff alert shows the lock time in the restaurant's time zone", () => {
    const e = staffLockedEmail({
      restaurantName: "Chai Spot",
      staffName: "Bilal",
      branchName: "Main",
      deviceLabel: "Counter tablet",
      lockedUntil: new Date("2026-12-16T10:45:00Z"),
      attempts: 5,
      timeZone: "Asia/Karachi",
    })
    expect(e.subject).toBe("Bilal is locked out at Chai Spot")
    expect(e.text).toContain("Locked until: 15:45")
    expect(e.text).toContain("/dashboard/staff")
  })

  it("weekly digest shows only the engines that are on, with week-on-week change", () => {
    const base = { restaurantName: "Chai Spot", weekStart: new Date("2026-12-07T00:00:00Z"), timeZone: "Asia/Karachi" }
    const minimal = weeklyDigestEmail({ ...base, week: { visits: 10, newCustomers: 4, returningCustomers: 2 } })
    expect(minimal.subject).toBe("Chai Spot: 10 visits last week")
    expect(minimal.text).toContain("7 Dec – 13 Dec")
    expect(minimal.text).not.toMatch(/Revenue|Stamps|orders/)

    const full = weeklyDigestEmail({
      ...base,
      week: { visits: 110, newCustomers: 4, returningCustomers: 2, ordersPaid: 5, revenuePaid: { minor: 150_000, currency: "PKR" } },
      previousWeek: { visits: 100, newCustomers: 4, returningCustomers: 0 },
    })
    expect(full.text).toContain("Visits: 110 (+10% vs last week)")
    expect(full.text).toContain("New guests: 4 (Same as last week)")
    expect(full.text).toMatch(/Revenue: PKR\s1,500/)
    expect(full.text).not.toMatch(/undefined|NaN/)
  })

  it("weekChange", () => {
    expect(weekChange(5, undefined)).toBeNull()
    expect(weekChange(5, 0)).toBeNull()
    expect(weekChange(0, 0)).toBe("Same as last week")
    expect(weekChange(90, 100)).toBe("-10% vs last week")
  })

  it("the Supabase sign-in template file matches the layout (run pnpm email:auth-templates)", () => {
    const e = authSignInEmail()
    const file = readFileSync(join(process.cwd(), "supabase", "templates", "magic_link.html"), "utf8")
    expect(file).toBe(e.html)
    expect(e.html).toContain("{{ .Token }}")
    expect(e.html).toContain('href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&amp;type=email"')
  })
})
