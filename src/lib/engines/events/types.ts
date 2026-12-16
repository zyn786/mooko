/** Who caused an event. System events (scheduler, cron) have no actor id. */
export type EventActor =
  | { type: "system"; id?: null }
  | { type: "user" | "staff" | "customer"; id: string }

/** Payload values: ids, numbers, flags and short codes. Never secrets or free text. */
export type EventValue = string | number | boolean | null | EventValue[] | { [key: string]: EventValue }
export type EventPayload = { [key: string]: EventValue }

export type PublishInput = {
  /** `<subject>.<past-tense verb>`, e.g. `order.paid`. */
  type: string
  /** Unique per logical event: a repeat with the same key is a no-op that returns the first id. */
  idempotencyKey: string
  payload?: EventPayload
  restaurantId?: string | null
  branchId?: string | null
  actor?: EventActor
  /** Main entity the event is about (order id, customer id …), for lookups. */
  subjectId?: string | null
  /** Defaults to now. */
  occurredAt?: Date
}

/** An event as a handler receives it. */
export type DeliveredEvent = {
  id: string
  type: string
  restaurantId: string | null
  branchId: string | null
  actor: { type: EventActor["type"]; id: string | null }
  subjectId: string | null
  payload: EventPayload
  schemaVersion: number
  occurredAt: Date
}

/** Must be idempotent on `event.id`: the same event can arrive more than once. */
export type EventHandler = (event: DeliveredEvent) => Promise<void>

export type ClaimedDelivery = {
  deliveryId: string
  claimToken: string
  handler: string
  attempt: number
  event: DeliveredEvent
}

export type DeliveryStatus = "done" | "failed" | "dead"

/** Storage behind the engine (Supabase in the app, in-memory in tests). */
export type EventStore = {
  publish(input: PublishInput): Promise<string>
  claim(limit: number, leaseSeconds: number): Promise<ClaimedDelivery[]>
  /** Returns the new status, or null when the claim is stale (lease expired and re-claimed). */
  complete(deliveryId: string, claimToken: string, error: string | null): Promise<DeliveryStatus | null>
  runScheduler(now?: Date): Promise<number>
}

export type DrainResult = { claimed: number; done: number; failed: number; dead: number; stale: number }
