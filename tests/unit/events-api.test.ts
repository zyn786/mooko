import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
const after = vi.fn()
vi.mock("next/server", async (importOriginal) => ({ ...(await importOriginal<object>()), after }))
const rpc = vi.fn()
let adminAvailable = true
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => (adminAvailable ? { rpc } : null) }))
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc }) }))

const events = await import("@/lib/engines/events")
const { isV2Enabled } = await import("@/config/flags")

const RID = "0b9f3a52-6c1e-4a5f-9d1e-2f6a7b8c9d0e"

describe("V2 flags", () => {
  it("are on only for the exact value 'on'", () => {
    expect(isV2Enabled("EVENTS", {})).toBe(false)
    expect(isV2Enabled("EVENTS", { V2_EVENTS: "off" })).toBe(false)
    expect(isV2Enabled("EVENTS", { V2_EVENTS: "true" })).toBe(false)
    expect(isV2Enabled("EVENTS", { V2_EVENTS: "1" })).toBe(false)
    expect(isV2Enabled("EVENTS", { V2_EVENTS: "on" })).toBe(true)
    expect(isV2Enabled("EVENTS", { V2_EVENTS: " on " })).toBe(true)
  })
})

describe("events public API (contract with the database RPCs)", () => {
  beforeEach(() => {
    rpc.mockReset()
    after.mockReset()
    adminAvailable = true
  })
  afterEach(() => vi.unstubAllEnvs())

  it("publish validates, then calls events_publish with nulls left out", async () => {
    rpc.mockResolvedValueOnce({ data: "event-id", error: null })
    const id = await events.publish({
      type: "schedule.daily",
      idempotencyKey: `schedule.daily:${RID}:2026-12-16`,
      payload: { date: "2026-12-16" },
      restaurantId: RID,
    })
    expect(id).toBe("event-id")
    expect(rpc).toHaveBeenCalledWith("events_publish", {
      p_type: "schedule.daily",
      p_idempotency_key: `schedule.daily:${RID}:2026-12-16`,
      p_payload: { date: "2026-12-16" },
      p_restaurant: RID,
      p_branch: undefined,
      p_actor_type: "system",
      p_actor_id: undefined,
      p_subject_id: undefined,
      p_occurred_at: undefined,
    })
  })

  it("publish refuses a secret in the payload before touching the database", async () => {
    await expect(
      events.publish({ type: "owner.signed_up", idempotencyKey: "k", payload: { token: "abc" } }),
    ).rejects.toThrow(/secret/)
    expect(rpc).not.toHaveBeenCalled()
  })

  it("publishing the same key twice returns the same event (database is idempotent)", async () => {
    rpc.mockResolvedValue({ data: "same-id", error: null })
    const input = { type: "schedule.daily", idempotencyKey: "same-key" }
    expect(await events.publish(input)).toBe(await events.publish(input))
  })

  it("tick runs the scheduler, then drains with claim/complete", async () => {
    events.subscribe("test.ticked", "alpha.onTicked", async () => {})
    rpc.mockImplementation(async (fn: string) => {
      if (fn === "events_run_scheduler") return { data: 2, error: null }
      if (fn === "events_claim") {
        const calls = rpc.mock.calls.filter((c) => c[0] === "events_claim").length
        return calls === 1
          ? {
              data: [
                {
                  delivery_id: "d1",
                  claim_token: "t1",
                  handler: "alpha.onTicked",
                  attempt: 1,
                  event_id: "e1",
                  type: "test.ticked",
                  restaurant_id: RID,
                  branch_id: null,
                  actor_type: "system",
                  actor_id: null,
                  subject_id: null,
                  payload: {},
                  schema_version: 1,
                  occurred_at: "2026-12-16T10:00:00Z",
                },
              ],
              error: null,
            }
          : { data: [], error: null }
      }
      if (fn === "events_complete") return { data: "done", error: null }
      throw new Error(`unexpected rpc ${fn}`)
    })
    const result = await events.tick()
    expect(result.errors).toEqual([])
    expect(result.scheduled).toBe(2)
    expect(result.delivery).toMatchObject({ claimed: 1, done: 1 })
    expect(rpc).toHaveBeenCalledWith("events_complete", { p_delivery: "d1", p_claim_token: "t1", p_error: undefined })
  })

  it("tick reports a scheduler failure but still delivers", async () => {
    rpc.mockImplementation(async (fn: string) =>
      fn === "events_run_scheduler" ? { data: null, error: { message: "boom" } } : { data: [], error: null },
    )
    const result = await events.tick()
    expect(result.scheduled).toBeNull()
    expect(result.delivery).toMatchObject({ claimed: 0 })
    expect(result.errors[0]).toMatch(/boom/)
  })

  it("tick reports a missing service role key instead of throwing", async () => {
    adminAvailable = false
    const result = await events.tick()
    expect(result.errors[0]).toMatch(/SUPABASE_SERVICE_ROLE_KEY/)
  })

  it("drainAfterResponse schedules work only when V2_EVENTS is on", () => {
    vi.stubEnv("V2_EVENTS", "off")
    events.drainAfterResponse()
    expect(after).not.toHaveBeenCalled()
    vi.stubEnv("V2_EVENTS", "on")
    events.drainAfterResponse()
    expect(after).toHaveBeenCalledOnce()
  })

  it("replay maps database refusals to reasons", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: null })
    expect(await events.replayDelivery("d1")).toEqual({ ok: true })
    rpc.mockResolvedValueOnce({ data: null, error: { code: "42501", message: "forbidden" } })
    expect(await events.replayDelivery("d1")).toEqual({ ok: false, reason: "forbidden" })
    rpc.mockResolvedValueOnce({ data: null, error: { code: "P0001", message: "delivery_not_replayable" } })
    expect(await events.replayDelivery("d1")).toEqual({ ok: false, reason: "not_replayable" })
  })
})
