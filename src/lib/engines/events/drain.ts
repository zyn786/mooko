import type { EventRegistry } from "./registry"
import type { DrainResult, EventStore } from "./types"

export type DrainOptions = {
  /** Deliveries claimed per round trip. */
  batchSize?: number
  /** Claim lease. Must comfortably exceed the time one batch takes. */
  leaseSeconds?: number
  /** Stop claiming new batches after this long (the cron tick runs every minute). */
  budgetMs?: number
  now?: () => number
}

const MAX_ERROR_LENGTH = 500

function errorText(error: unknown): string {
  const text = error instanceof Error ? `${error.name}: ${error.message}` : String(error)
  return text.slice(0, MAX_ERROR_LENGTH) || "Unknown error"
}

/**
 * Delivers due events to their handlers, batch by batch, until nothing is due or the time
 * budget is spent. Failures are recorded on the delivery (the database schedules the retry
 * or marks it dead); one failing handler never stops the others.
 */
export async function drain(store: EventStore, registry: EventRegistry, options: DrainOptions = {}): Promise<DrainResult> {
  const { batchSize = 10, leaseSeconds = 120, budgetMs = 20_000, now = Date.now } = options
  const started = now()
  const result: DrainResult = { claimed: 0, done: 0, failed: 0, dead: 0, stale: 0 }

  while (now() - started < budgetMs) {
    const batch = await store.claim(batchSize, leaseSeconds)
    for (const delivery of batch) {
      result.claimed++
      const fn = registry.get(delivery.event.type, delivery.handler)
      let error: string | null = null
      if (!fn) {
        error = `No handler registered: ${delivery.handler} for ${delivery.event.type}`
      } else {
        try {
          await fn(delivery.event)
        } catch (e) {
          error = errorText(e)
        }
      }
      const status = await store.complete(delivery.deliveryId, delivery.claimToken, error)
      if (status === null) result.stale++
      else result[status]++
    }
    if (batch.length < batchSize) break
  }
  return result
}
