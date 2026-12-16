import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
class WebPushError extends Error {
  constructor(public statusCode: number) {
    super(`push ${statusCode}`)
  }
}
const sendNotification = vi.fn()
vi.mock("web-push", () => ({ sendNotification, WebPushError }))

const { createWebPushProvider } = await import("@/lib/engines/notification/push")
const { isV2Enabled } = await import("@/config/flags")

const keys = { publicKey: "pub", privateKey: "priv", subject: "mailto:ops@mooko.app" }
const target = { endpoint: "https://push.example/1", p256dh: "p", auth: "a" }
const payload = { title: "Cafe", body: "Stamp added", url: "/me/card/cafe", tag: "t" }

describe("web push provider", () => {
  it("sends the JSON payload with TTL, topic and VAPID details", async () => {
    sendNotification.mockResolvedValueOnce({ statusCode: 201 })
    const res = await createWebPushProvider(keys).send(target, payload, { topic: "abc", ttlSeconds: 86400 })
    expect(res).toEqual({ ok: true, status: 201 })
    expect(sendNotification).toHaveBeenCalledWith(
      { endpoint: target.endpoint, keys: { p256dh: "p", auth: "a" } },
      JSON.stringify(payload),
      expect.objectContaining({ TTL: 86400, topic: "abc", vapidDetails: keys }),
    )
  })

  it("reports 404/410 as gone and other failures as transient", async () => {
    const provider = createWebPushProvider(keys)
    sendNotification.mockRejectedValueOnce(new WebPushError(410))
    expect(await provider.send(target, payload, { topic: "a", ttlSeconds: 1 })).toEqual({ ok: false, gone: true, status: 410 })
    sendNotification.mockRejectedValueOnce(new WebPushError(503))
    expect(await provider.send(target, payload, { topic: "a", ttlSeconds: 1 })).toEqual({ ok: false, gone: false, status: 503 })
    sendNotification.mockRejectedValueOnce(new Error("ECONNRESET"))
    expect(await provider.send(target, payload, { topic: "a", ttlSeconds: 1 })).toEqual({ ok: false, gone: false, status: 0 })
  })
})

describe("V2_NOTIFICATIONS flag", () => {
  it("is off by default and needs V2_EVENTS", () => {
    expect(isV2Enabled("NOTIFICATIONS", {})).toBe(false)
    expect(isV2Enabled("NOTIFICATIONS", { V2_NOTIFICATIONS: "on" })).toBe(false)
    expect(isV2Enabled("NOTIFICATIONS", { V2_NOTIFICATIONS: "on", V2_EVENTS: "on" })).toBe(true)
  })
})
