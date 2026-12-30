import { createHash, createHmac } from "node:crypto"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
vi.mock("@/config/env", () => ({ appUrl: "http://localhost:3000", publicEnv: {} }))
vi.mock("@/lib/supabase/options", () => ({ sessionCookieOptions: { path: "/", sameSite: "lax", secure: false } }))

const jar = new Map<string, string>()
const cookieSets: { name: string; options: Record<string, unknown> }[] = []
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
    set: (name: string, value: string, options: Record<string, unknown>) => {
      cookieSets.push({ name, options })
      jar.set(name, value)
    },
    delete: (name: string) => void jar.delete(name),
  }),
  headers: async () => new Headers({ "x-forwarded-for": "203.0.113.9" }),
}))
const refresh = vi.fn()
vi.mock("next/cache", () => ({ refresh }))

const adminRpc = vi.fn()
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({ rpc: adminRpc }) }))
const rateLimit = vi.fn(async () => true)
vi.mock("@/lib/security/rate-limit", () => ({ rateLimit }))
const drainAfterResponse = vi.fn()
vi.mock("@/lib/engines/events", () => ({ drainAfterResponse }))
vi.mock("@/lib/engines/handlers", () => ({ registerAllHandlers: vi.fn() }))

const meta = await import("@/lib/whatsapp/meta")
const customer = await import("@/lib/engines/identity/customer")
const engine = await import("@/lib/engines/identity/customers-server")
const { customerProfileSchema } = await import("@/features/customers/schemas")
const actions = await import("@/features/customers/actions")
const route = await import("@/app/api/whatsapp/webhook/route")
const { isV2Enabled } = await import("@/config/flags")

const APP_SECRET = "0123456789abcdef0123456789abcdef"
const PHONE_ID = "1234567890"
const sha = (v: string) => createHash("sha256").update(v).digest("hex")
const sign = (body: string, secret = APP_SECRET) => `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`

function inbound(text: string, { from = "923001234567", id = "wamid.A", phoneId = PHONE_ID, type = "text" } = {}) {
  return {
    object: "whatsapp_business_account",
    entry: [
      {
        changes: [
          {
            field: "messages",
            value: { metadata: { phone_number_id: phoneId }, messages: [{ from, id, type, text: { body: text } }] },
          },
        ],
      },
    ],
  }
}

const USER_ID = "PK.13491208655302741918"

/** A guest with a WhatsApp username: Meta leaves `from` out and sends the business-scoped user id. */
function inboundHidden(text: string, userId: unknown = USER_ID) {
  const payload = inbound(text)
  const value = payload.entry[0].changes[0].value as { messages: Record<string, unknown>[] }
  delete value.messages[0].from
  value.messages[0].from_user_id = userId
  return payload
}

function stubWhatsApp() {
  vi.stubEnv("V2_EVENTS", "on")
  vi.stubEnv("V2_CUSTOMERS", "on")
  vi.stubEnv("WHATSAPP_APP_SECRET", APP_SECRET)
  vi.stubEnv("WHATSAPP_VERIFY_TOKEN", "verify-token-1234567")
  vi.stubEnv("WHATSAPP_PHONE_NUMBER_ID", PHONE_ID)
  vi.stubEnv("WHATSAPP_BUSINESS_NUMBER", "+923110000000")
}

beforeEach(() => {
  jar.clear()
  cookieSets.length = 0
  adminRpc.mockReset()
  rateLimit.mockClear()
  rateLimit.mockResolvedValue(true)
  refresh.mockClear()
  stubWhatsApp()
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe("flag", () => {
  it("needs V2_EVENTS", () => {
    expect(isV2Enabled("CUSTOMERS", { V2_CUSTOMERS: "on" })).toBe(false)
    expect(isV2Enabled("CUSTOMERS", { V2_CUSTOMERS: "on", V2_EVENTS: "on" })).toBe(true)
    expect(isV2Enabled("CUSTOMERS", { V2_EVENTS: "on" })).toBe(false)
  })
})

describe("Meta webhook helpers", () => {
  it("checks the X-Hub-Signature-256 HMAC of the raw body", () => {
    const body = JSON.stringify(inbound("hi"))
    expect(meta.isValidMetaSignature(body, sign(body), APP_SECRET)).toBe(true)
    expect(meta.isValidMetaSignature(body, sign(body, "f".repeat(32)), APP_SECRET)).toBe(false)
    expect(meta.isValidMetaSignature(`${body} `, sign(body), APP_SECRET)).toBe(false)
    expect(meta.isValidMetaSignature(body, null, APP_SECRET)).toBe(false)
    expect(meta.isValidMetaSignature(body, "sha1=abc", APP_SECRET)).toBe(false)
  })

  it("answers the subscription handshake only with the right token", () => {
    const ok = new URLSearchParams({ "hub.mode": "subscribe", "hub.verify_token": "tok-1234567890abcd", "hub.challenge": "42" })
    expect(meta.subscriptionChallenge(ok, "tok-1234567890abcd")).toBe("42")
    expect(meta.subscriptionChallenge(ok, "other-token-123456")).toBeNull()
    ok.set("hub.mode", "unsubscribe")
    expect(meta.subscriptionChallenge(ok, "tok-1234567890abcd")).toBeNull()
  })

  it("keeps only text messages sent to our number", () => {
    expect(meta.inboundTextMessages(inbound("Mooko code: AB3K9P"), PHONE_ID)).toEqual([
      { id: "wamid.A", from: "+923001234567", userId: null, text: "Mooko code: AB3K9P" },
    ])
    expect(meta.inboundTextMessages(inbound("x", { phoneId: "999" }), PHONE_ID)).toEqual([])
    expect(meta.inboundTextMessages(inbound("x", { type: "image" }), PHONE_ID)).toEqual([])
    expect(meta.inboundTextMessages(inbound("x", { from: "0300" }), PHONE_ID)).toEqual([])
    expect(meta.inboundTextMessages({ object: "page" }, PHONE_ID)).toEqual([])
    expect(meta.inboundTextMessages(null, PHONE_ID)).toEqual([])
  })

  it("keeps a sender whose number is hidden, by WhatsApp user id", () => {
    expect(meta.inboundTextMessages(inboundHidden("Mooko code: AB3K9P"), PHONE_ID)).toEqual([
      { id: "wamid.A", from: null, userId: USER_ID, text: "Mooko code: AB3K9P" },
    ])
    for (const bad of [null, "", 42, "13491208655302741918", "pk.123", "PK.", "PK.12 34", `PK.${"1".repeat(129)}`]) {
      expect(meta.inboundTextMessages(inboundHidden("x", bad), PHONE_ID)).toEqual([])
    }
    // Both are sent for most guests: both are kept.
    const both = inbound("x")
    Object.assign(both.entry[0].changes[0].value.messages[0], { from_user_id: USER_ID })
    expect(meta.inboundTextMessages(both, PHONE_ID)).toEqual([
      { id: "wamid.A", from: "+923001234567", userId: USER_ID, text: "x" },
    ])
  })

  it("builds a wa.me link with the text prefilled", () => {
    expect(meta.waMeLink("+923110000000", "Mooko code: AB3K9P")).toBe("https://wa.me/923110000000?text=Mooko%20code%3A%20AB3K9P")
    expect(meta.toE164("923001234567")).toBe("+923001234567")
    expect(meta.toE164("12")).toBeNull()
  })
})

describe("verification codes", () => {
  it("are 6 characters from the look-alike-free alphabet", () => {
    for (let i = 0; i < 50; i++) expect(customer.newVerificationCode()).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/)
  })

  it("are found in the prefilled message, edited text and lower case", () => {
    expect(customer.codesInMessage("Mooko code: AB3K9P")).toEqual(["AB3K9P"])
    expect(customer.codesInMessage("mooko code: ab3k9p thanks")).toEqual(["AB3K9P"])
    expect(customer.codesInMessage("AB3K9P")).toEqual(["AB3K9P"])
    // Without the "code:" tag every code-shaped word is a candidate (at most 3; a wrong one matches nothing).
    expect(customer.codesInMessage("straws AB3K9P")).toEqual(["STRAWS", "AB3K9P"])
    // Words with letters outside the alphabet (I, L, O, 0, 1) can't be codes.
    expect(customer.codesInMessage("please verify AB3K9P")).toEqual(["AB3K9P"])
    expect(customer.codesInMessage("AB3K9PX")).toEqual([])
    expect(customer.codesInMessage("hello there")).toEqual([])
    expect(customer.codesInMessage("A B C D")).toEqual([])
  })

  it("hash the same whatever the case", () => {
    expect(customer.hashVerificationCode("ab3k9p")).toBe(customer.hashVerificationCode("AB3K9P"))
    expect(customer.hashVerificationCode("AB3K9P")).toMatch(/^[0-9a-f]{64}$/)
  })

  it("formats Pakistani numbers", () => {
    expect(customer.formatWhatsapp("+923001234567")).toBe("+92 300 1234567")
    expect(customer.formatWhatsapp("+447700900123")).toBe("+447700900123")
  })
})

describe("profile schema", () => {
  const base = { name: "Ayesha", email: "", birthMonth: null, birthDay: null }
  it("accepts a name alone and empties optional fields", () => {
    expect(customerProfileSchema.parse(base)).toEqual({ ...base, email: null })
  })
  it("checks the birthday is a real day, 29 February allowed", () => {
    expect(customerProfileSchema.safeParse({ ...base, birthMonth: 2, birthDay: 29 }).success).toBe(true)
    expect(customerProfileSchema.safeParse({ ...base, birthMonth: 2, birthDay: 30 }).success).toBe(false)
    expect(customerProfileSchema.safeParse({ ...base, birthMonth: 4, birthDay: 31 }).success).toBe(false)
    expect(customerProfileSchema.safeParse({ ...base, birthMonth: 4, birthDay: null }).success).toBe(false)
  })
  it("refuses a bad email and an empty name", () => {
    expect(customerProfileSchema.safeParse({ ...base, email: "nope" }).success).toBe(false)
    expect(customerProfileSchema.safeParse({ ...base, name: "  " }).success).toBe(false)
  })
})

describe("customer profile", () => {
  const row = { id: "c1", stage: "anonymous", name: null, whatsapp: null, verified_at: null, email: null, birth_month: null, birth_day: null }

  it("is created only on opt-in, with an httpOnly cookie holding a random secret", async () => {
    adminRpc.mockResolvedValueOnce({ data: row, error: null })
    const result = await actions.createCustomerProfileAction()
    expect(result.ok).toBe(true)
    const secret = jar.get(customer.CUSTOMER_COOKIE)!
    expect(secret).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(cookieSets[0].options).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/" })
    // Only the hash goes to the database.
    expect(adminRpc).toHaveBeenCalledWith("customer_create", { p_secret_hash: sha(secret) })
  })

  it("is not reachable while the flag is off", async () => {
    vi.stubEnv("V2_CUSTOMERS", "off")
    expect((await actions.createCustomerProfileAction()).ok).toBe(false)
    expect((await actions.startVerificationAction()).ok).toBe(false)
    expect(adminRpc).not.toHaveBeenCalled()
  })

  it("reuses the existing profile instead of creating a second one", async () => {
    jar.set(customer.CUSTOMER_COOKIE, "a".repeat(43))
    adminRpc.mockResolvedValueOnce({ data: row, error: null })
    expect((await engine.createCustomerProfile()).ok).toBe(true)
    expect(adminRpc).toHaveBeenCalledTimes(1)
    expect(adminRpc).toHaveBeenCalledWith("customer_get", { p_secret_hash: sha("a".repeat(43)) })
  })

  it("validates the profile before saving", async () => {
    jar.set(customer.CUSTOMER_COOKIE, "a".repeat(43))
    const bad = await actions.updateCustomerProfileAction({ name: "A", email: "", birthMonth: 2, birthDay: 31 })
    expect(bad).toMatchObject({ ok: false, fieldErrors: { birthday: expect.any(String) } })
    expect(adminRpc).not.toHaveBeenCalled()
  })

  it("delete clears the cookie", async () => {
    jar.set(customer.CUSTOMER_COOKIE, "a".repeat(43))
    adminRpc.mockResolvedValueOnce({ data: true, error: null })
    expect((await actions.deleteCustomerProfileAction()).ok).toBe(true)
    expect(jar.has(customer.CUSTOMER_COOKIE)).toBe(false)
  })

  it("starts a verification with a wa.me link and stores only the code hash", async () => {
    jar.set(customer.CUSTOMER_COOKIE, "a".repeat(43))
    adminRpc
      .mockResolvedValueOnce({ data: row, error: null })
      .mockResolvedValueOnce({ data: { request_id: "r1", expires_at: "2026-12-16T10:10:00Z" }, error: null })
    const result = await actions.startVerificationAction()
    expect(result.ok).toBe(true)
    const data = result.ok ? result.data! : null
    expect(data?.link).toBe(`https://wa.me/923110000000?text=${encodeURIComponent(`Mooko code: ${data?.code}`)}`)
    expect(adminRpc).toHaveBeenLastCalledWith("customer_start_verification", {
      p_secret_hash: sha("a".repeat(43)),
      p_code_hash: customer.hashVerificationCode(data!.code),
    })
  })
})

describe("POST /api/whatsapp/webhook", () => {
  const post = (body: string, signature?: string) =>
    route.POST(
      new Request("https://www.mooko.app/api/whatsapp/webhook", {
        method: "POST",
        body,
        headers: signature ? { "x-hub-signature-256": signature } : {},
      }),
    )

  it("is not served while V2_CUSTOMERS is off", async () => {
    vi.stubEnv("V2_CUSTOMERS", "off")
    const body = JSON.stringify(inbound("Mooko code: AB3K9P"))
    expect((await post(body, sign(body))).status).toBe(404)
  })

  it("refuses an unsigned or wrongly signed request", async () => {
    const body = JSON.stringify(inbound("Mooko code: AB3K9P"))
    expect((await post(body)).status).toBe(401)
    expect((await post(body, sign(body, "f".repeat(32)))).status).toBe(401)
    expect(adminRpc).not.toHaveBeenCalled()
  })

  it("completes a verification from the code in the message", async () => {
    adminRpc.mockResolvedValueOnce({ data: "verified", error: null })
    const body = JSON.stringify(inbound("Mooko code: ab3k9p"))
    expect((await post(body, sign(body))).status).toBe(200)
    expect(adminRpc).toHaveBeenCalledWith("customer_complete_verification", {
      p_code_hash: customer.hashVerificationCode("AB3K9P"),
      p_whatsapp: "+923001234567",
      p_message_id: "wamid.A",
      p_whatsapp_user: null,
    })
    // Loyalty hears about the verification right after the response.
    expect(drainAfterResponse).toHaveBeenCalled()
  })

  it("completes a verification when the guest's number is hidden, limited per user id", async () => {
    adminRpc.mockResolvedValueOnce({ data: "verified", error: null })
    const body = JSON.stringify(inboundHidden("Mooko code: AB3K9P"))
    expect((await post(body, sign(body))).status).toBe(200)
    expect(adminRpc).toHaveBeenCalledWith("customer_complete_verification", {
      p_code_hash: customer.hashVerificationCode("AB3K9P"),
      p_whatsapp: null,
      p_message_id: "wamid.A",
      p_whatsapp_user: USER_ID,
    })
    expect(rateLimit).toHaveBeenCalledWith(expect.stringMatching(/^customer:inbound:.+/), 10, 3600)
  })

  it("ignores messages without a code and never stores their text", async () => {
    const body = JSON.stringify(inbound("hello, is the restaurant open?"))
    expect((await post(body, sign(body))).status).toBe(200)
    expect(adminRpc).not.toHaveBeenCalled()
  })

  it("rate limits each sender", async () => {
    rateLimit.mockResolvedValueOnce(false)
    const body = JSON.stringify(inbound("Mooko code: AB3K9P"))
    expect((await post(body, sign(body))).status).toBe(200)
    expect(adminRpc).not.toHaveBeenCalled()
  })

  it("asks Meta to retry when the database fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined)
    adminRpc.mockResolvedValueOnce({ data: null, error: { message: "boom" } })
    const body = JSON.stringify(inbound("Mooko code: AB3K9P"))
    expect((await post(body, sign(body))).status).toBe(500)
  })

  it("answers Meta's GET handshake", async () => {
    const url = "https://www.mooko.app/api/whatsapp/webhook?hub.mode=subscribe&hub.challenge=777&hub.verify_token="
    expect(await (await route.GET(new Request(`${url}verify-token-1234567`))).text()).toBe("777")
    expect((await route.GET(new Request(`${url}wrong`))).status).toBe(403)
  })
})

describe("identity.onDailyBirthdays", () => {
  const run = async (date: unknown) => {
    let handler: ((e: never) => Promise<void>) | null = null
    engine.registerIdentityHandlers((type, name, fn) => {
      expect([type, name]).toEqual(["schedule.daily", "identity.onDailyBirthdays"])
      handler = fn as never
    })
    await handler!({ id: "e1", payload: { date } } as never)
  }

  beforeEach(() => {
    adminRpc.mockReset()
    adminRpc.mockResolvedValue({ data: 0, error: null })
    vi.stubEnv("V2_EVENTS", "on")
    vi.stubEnv("V2_CUSTOMERS", "on")
  })
  afterEach(() => vi.unstubAllEnvs())

  it("publishes birthdays on the first of a month only", async () => {
    await run("2026-12-16")
    expect(adminRpc).not.toHaveBeenCalled()
    await run("2027-01-01")
    expect(adminRpc).toHaveBeenCalledWith("customer_publish_birthdays", { p_date: "2027-01-01" })
  })

  it("is a no-op while customers are off", async () => {
    vi.stubEnv("V2_CUSTOMERS", "off")
    await run("2027-01-01")
    expect(adminRpc).not.toHaveBeenCalled()
  })
})
