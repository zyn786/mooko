import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
const tick = vi.fn()
vi.mock("@/lib/engines/events", () => ({ tick }))
vi.mock("@/lib/engines/handlers", () => ({ registerAllHandlers: vi.fn() }))
const sendDueNotifications = vi.fn(async (): Promise<unknown> => null)
vi.mock("@/lib/engines/notification", () => ({ sendDueNotifications }))

const { POST } = await import("@/app/api/cron/tick/route")

const SECRET = "s".repeat(40)
const request = (auth?: string) =>
  new Request("https://www.mooko.app/api/cron/tick", {
    method: "POST",
    headers: auth ? { authorization: auth } : {},
  }) as unknown as Parameters<typeof POST>[0]

describe("POST /api/cron/tick", () => {
  beforeEach(() => {
    tick.mockReset()
    vi.stubEnv("V2_EVENTS", "on")
    vi.stubEnv("CRON_SECRET", SECRET)
    vi.spyOn(console, "error").mockImplementation(() => undefined)
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it("is not served while V2_EVENTS is off (V1 unchanged)", async () => {
    vi.stubEnv("V2_EVENTS", "off")
    const res = await POST(request(`Bearer ${SECRET}`))
    expect(res.status).toBe(404)
    expect(tick).not.toHaveBeenCalled()
  })

  it("is disabled without CRON_SECRET", async () => {
    vi.stubEnv("CRON_SECRET", "")
    expect((await POST(request(`Bearer ${SECRET}`))).status).toBe(503)
  })

  it("refuses a missing or wrong secret", async () => {
    expect((await POST(request())).status).toBe(403)
    expect((await POST(request("Bearer nope"))).status).toBe(403)
    expect(tick).not.toHaveBeenCalled()
  })

  it("runs one tick with the right secret", async () => {
    tick.mockResolvedValueOnce({ scheduled: 1, delivery: { claimed: 0, done: 0, failed: 0, dead: 0, stale: 0 }, errors: [] })
    const res = await POST(request(`Bearer ${SECRET}`))
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ ok: true, scheduled: 1 })
  })

  it("sends notifications held over quiet hours after delivering events", async () => {
    tick.mockResolvedValueOnce({ scheduled: 0, delivery: null, errors: [] })
    sendDueNotifications.mockResolvedValueOnce({ sent: 2, suppressed: 0, failed: 0, retrying: 0 })
    const res = await POST(request(`Bearer ${SECRET}`))
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ notifications: { sent: 2 } })
  })

  it("answers 500 when sending held notifications failed", async () => {
    tick.mockResolvedValueOnce({ scheduled: 0, delivery: null, errors: [] })
    sendDueNotifications.mockRejectedValueOnce(new Error("db down"))
    expect((await POST(request(`Bearer ${SECRET}`))).status).toBe(500)
  })

  it("answers 500 when part of the tick failed", async () => {
    tick.mockResolvedValueOnce({ scheduled: null, delivery: null, errors: ["boom"] })
    const res = await POST(request(`Bearer ${SECRET}`))
    expect(res.status).toBe(500)
    expect(await res.json()).toMatchObject({ ok: false })
  })
})
