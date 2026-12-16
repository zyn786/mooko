import "server-only"
import { after } from "next/server"
import { isV2Enabled } from "@/config/flags"
import { createAdminClient } from "@/lib/supabase/admin"
import { drain as drainWith, type DrainOptions } from "./drain"
import { createRegistry } from "./registry"
import { supabaseEventStore } from "./store"
import type { DrainResult, EventHandler, EventStore, PublishInput } from "./types"
import { validatePublishInput } from "./validate"

/**
 * Event engine: public API (docs/v2/SPEC.md "Event engine", docs/v2/M1-events.md).
 *
 * - Same-transaction publishing (transactional outbox) happens in SQL: an engine's RPC calls
 *   `app.publish_event(...)` next to its state change. `publish()` here is for events the app
 *   server raises outside such an RPC.
 * - `subscribe()` maps a handler name from `event_subscriptions` to its code. Handlers must be
 *   idempotent on the event id.
 * - Delivery: `drainAfterResponse()` right after a request that published, and `tick()` every
 *   minute from /api/cron/tick (scheduler + retries).
 */

const registry = createRegistry()

function store(): EventStore {
  const admin = createAdminClient()
  if (!admin) throw new Error("Event engine needs SUPABASE_SERVICE_ROLE_KEY")
  return supabaseEventStore(admin)
}

/** Records an event (idempotent on `idempotencyKey`) and queues one delivery per subscriber. Returns the event id. */
export async function publish(input: PublishInput): Promise<string> {
  validatePublishInput(input)
  return store().publish(input)
}

export function subscribe(type: string, handlerName: string, fn: EventHandler): void {
  registry.subscribe(type, handlerName, fn)
}

/** Delivers due events until none are due or the time budget is spent. */
export async function drain(options?: DrainOptions): Promise<DrainResult> {
  return drainWith(store(), registry, options)
}

/** Tries delivery once the current response has been sent (no-op while V2_EVENTS is off). */
export function drainAfterResponse(): void {
  if (!isV2Enabled("EVENTS")) return
  after(async () => {
    try {
      await drain({ budgetMs: 10_000 })
    } catch (error) {
      console.error("[events] after-response drain failed", error instanceof Error ? error.message : error)
    }
  })
}

export type TickResult = { scheduled: number | null; delivery: DrainResult | null; errors: string[] }

/** One cron tick: emit due schedule.daily / schedule.weekly events, then deliver. */
export async function tick(now?: Date): Promise<TickResult> {
  let s: EventStore
  try {
    s = store()
  } catch (error) {
    return { scheduled: null, delivery: null, errors: [error instanceof Error ? error.message : String(error)] }
  }
  const errors: string[] = []
  let scheduled: number | null = null
  let delivery: DrainResult | null = null
  try {
    scheduled = await s.runScheduler(now)
  } catch (error) {
    errors.push(error instanceof Error ? error.message : String(error))
  }
  try {
    delivery = await drainWith(s, registry, { budgetMs: 25_000 })
  } catch (error) {
    errors.push(error instanceof Error ? error.message : String(error))
  }
  return { scheduled, delivery, errors }
}

export { listProblemDeliveries, replayDelivery } from "./admin"
export type { ProblemDelivery, ProblemStatus, ReplayResult } from "./admin"
export type { DeliveredEvent, DrainResult, EventActor, EventHandler, EventPayload, PublishInput } from "./types"
