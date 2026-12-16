import { describe, expect, it, vi } from "vitest"
import { drain } from "@/lib/engines/events/drain"
import { createRegistry } from "@/lib/engines/events/registry"
import type { ClaimedDelivery, DeliveredEvent, DeliveryStatus, EventStore } from "@/lib/engines/events/types"
import { validatePublishInput } from "@/lib/engines/events/validate"

const RID = "0b9f3a52-6c1e-4a5f-9d1e-2f6a7b8c9d0e"

function event(id: string, type = "test.happened"): DeliveredEvent {
  return {
    id,
    type,
    restaurantId: RID,
    branchId: null,
    actor: { type: "system", id: null },
    subjectId: null,
    payload: {},
    schemaVersion: 1,
    occurredAt: new Date("2026-12-16T10:00:00Z"),
  }
}

/** In-memory store with the database's claim/complete contract (tokens, one completion per claim). */
function memoryStore(deliveries: { id: string; handler: string; event: DeliveredEvent }[]) {
  const queue = deliveries.map((d) => ({ ...d, token: null as string | null, status: "pending" as string, attempts: 0 }))
  const completions: { id: string; error: string | null }[] = []
  let n = 0
  const store: EventStore = {
    publish: vi.fn(),
    runScheduler: vi.fn(),
    async claim(limit) {
      const due = queue.filter((d) => d.status === "pending" && d.token === null).slice(0, limit)
      return due.map((d): ClaimedDelivery => {
        d.token = `t${++n}`
        d.attempts++
        return { deliveryId: d.id, claimToken: d.token, handler: d.handler, attempt: d.attempts, event: d.event }
      })
    },
    async complete(id, token, error): Promise<DeliveryStatus | null> {
      const d = queue.find((q) => q.id === id)
      if (!d || d.token !== token) return null
      d.token = null
      completions.push({ id, error })
      d.status = error === null ? "done" : "failed"
      return d.status as DeliveryStatus
    },
  }
  return { store, queue, completions }
}

describe("event registry", () => {
  it("maps (type, handler name) to code and rejects bad names", () => {
    const registry = createRegistry()
    const fn = vi.fn(async () => {})
    registry.subscribe("order.paid", "loyalty.onOrderPaid", fn)
    registry.subscribe("order.paid", "loyalty.onOrderPaid", fn) // same fn again: fine
    expect(registry.get("order.paid", "loyalty.onOrderPaid")).toBe(fn)
    expect(registry.get("order.voided", "loyalty.onOrderPaid")).toBeUndefined()
    expect(() => registry.subscribe("order.paid", "loyalty.onOrderPaid", async () => {})).toThrow(/already/)
    expect(() => registry.subscribe("Order Paid", "loyalty.onOrderPaid", fn)).toThrow(/event type/)
    expect(() => registry.subscribe("order.paid", "onOrderPaid", fn)).toThrow(/handler name/)
  })
})

describe("drain", () => {
  it("runs each claimed delivery once and records success", async () => {
    const registry = createRegistry()
    const seen: string[] = []
    registry.subscribe("test.happened", "alpha.onHappened", async (e) => void seen.push(e.id))
    const { store, completions } = memoryStore([
      { id: "d1", handler: "alpha.onHappened", event: event("e1") },
      { id: "d2", handler: "alpha.onHappened", event: event("e2") },
    ])
    const result = await drain(store, registry, { batchSize: 10 })
    expect(seen).toEqual(["e1", "e2"])
    expect(result).toEqual({ claimed: 2, done: 2, failed: 0, dead: 0, stale: 0 })
    expect(completions).toEqual([
      { id: "d1", error: null },
      { id: "d2", error: null },
    ])
    // Nothing left: a second drain delivers nothing again.
    expect(await drain(store, registry)).toEqual({ claimed: 0, done: 0, failed: 0, dead: 0, stale: 0 })
    expect(seen).toHaveLength(2)
  })

  it("records a failing handler and keeps going with the rest", async () => {
    const registry = createRegistry()
    registry.subscribe("test.happened", "alpha.onHappened", async (e) => {
      if (e.id === "e1") throw new Error("database down")
    })
    const { store, completions } = memoryStore([
      { id: "d1", handler: "alpha.onHappened", event: event("e1") },
      { id: "d2", handler: "alpha.onHappened", event: event("e2") },
    ])
    const result = await drain(store, registry)
    expect(result).toMatchObject({ claimed: 2, done: 1, failed: 1 })
    expect(completions[0]).toEqual({ id: "d1", error: "Error: database down" })
  })

  it("fails a delivery whose handler is not registered (retried, then dead)", async () => {
    const { store, completions } = memoryStore([{ id: "d1", handler: "beta.onHappened", event: event("e1") }])
    const result = await drain(store, createRegistry())
    expect(result.failed).toBe(1)
    expect(completions[0].error).toBe("No handler registered: beta.onHappened for test.happened")
  })

  it("counts a stale claim (lease taken over) without overwriting it", async () => {
    const registry = createRegistry()
    registry.subscribe("test.happened", "alpha.onHappened", async () => {})
    const { store, queue } = memoryStore([{ id: "d1", handler: "alpha.onHappened", event: event("e1") }])
    const realComplete = store.complete
    store.complete = async (id, _token, error) => {
      queue[0].token = "taken-over" // another worker re-claimed after the lease expired
      return realComplete(id, "old-token", error)
    }
    expect(await drain(store, registry)).toMatchObject({ claimed: 1, done: 0, stale: 1 })
  })

  it("stops claiming once the time budget is spent", async () => {
    const registry = createRegistry()
    registry.subscribe("test.happened", "alpha.onHappened", async () => {})
    const { store } = memoryStore(
      Array.from({ length: 30 }, (_, i) => ({ id: `d${i}`, handler: "alpha.onHappened", event: event(`e${i}`) })),
    )
    let clock = 0
    const result = await drain(store, registry, {
      batchSize: 10,
      budgetMs: 1000,
      now: () => (clock += 600), // start 600; 600 ms used after it (go); 1200 ms used (stop)
    })
    expect(result.claimed).toBe(10)
  })

  it("truncates long error messages", async () => {
    const registry = createRegistry()
    registry.subscribe("test.happened", "alpha.onHappened", async () => {
      throw new Error("x".repeat(2000))
    })
    const { store, completions } = memoryStore([{ id: "d1", handler: "alpha.onHappened", event: event("e1") }])
    await drain(store, registry)
    expect(completions[0].error).toHaveLength(500)
  })
})

describe("validatePublishInput", () => {
  const base = { type: "order.paid", idempotencyKey: "order.paid:1", restaurantId: RID }

  it("accepts ids, numbers and short values", () => {
    expect(() =>
      validatePublishInput({
        ...base,
        payload: { order_id: RID, total: 125000, currency: "PKR", items: [{ menu_item_id: RID, qty: 2 }] },
        actor: { type: "staff", id: RID },
      }),
    ).not.toThrow()
  })

  it("rejects bad types, keys and ids", () => {
    expect(() => validatePublishInput({ ...base, type: "OrderPaid" })).toThrow(/event type/)
    expect(() => validatePublishInput({ ...base, idempotencyKey: "" })).toThrow(/Idempotency/)
    expect(() => validatePublishInput({ ...base, restaurantId: "42" })).toThrow(/UUID/)
    expect(() => validatePublishInput({ ...base, actor: { type: "user", id: "" } })).toThrow()
    expect(() => validatePublishInput({ ...base, payload: { OrderId: 1 } })).toThrow(/snake_case/)
  })

  it("refuses payload keys that name a secret, at any depth", () => {
    for (const key of ["token", "magic_link_token", "password", "otp", "pin", "api_key", "session_cookie"]) {
      expect(() => validatePublishInput({ ...base, payload: { [key]: "x" } })).toThrow(/secret/)
    }
    expect(() => validatePublishInput({ ...base, payload: { items: [{ secret: "x" }] } })).toThrow(/secret/)
    // Words that only contain those letters are fine.
    expect(() => validatePublishInput({ ...base, payload: { pinned: true, spin_count: 1 } })).not.toThrow()
  })

  it("refuses free text, non-finite numbers, deep nesting and big payloads", () => {
    expect(() => validatePublishInput({ ...base, payload: { note: "x".repeat(201) } })).toThrow(/longer/)
    expect(() => validatePublishInput({ ...base, payload: { total: Number.NaN } })).toThrow(/finite/)
    expect(() => validatePublishInput({ ...base, payload: { a: { b: { c: { d: { e: 1 } } } } } })).toThrow(/deeply/)
    const ids = Array.from({ length: 300 }, () => RID) // ~11.7 KB of JSON
    expect(() => validatePublishInput({ ...base, payload: { ids } })).toThrow(/bytes/)
  })
})
