import { EVENT_TYPE_RE } from "./registry"
import type { EventPayload, EventValue, PublishInput } from "./types"

const KEY_RE = /^[a-z][a-z0-9_]*$/
/** Payloads carry ids and numbers, never secrets: refuse keys that name one. */
const SECRET_KEY_RE = /(^|_)(secret|token|password|passcode|otp|pin|api_?key|cookie|session)(_|$)/
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const MAX_STRING = 200
/** Containers below the payload root (e.g. `items[{ … }]` is 2). */
const MAX_DEPTH = 3
const MAX_BYTES = 8192

function checkValue(value: EventValue, path: string, depth: number): void {
  if (value === null || typeof value === "boolean") return
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error(`Event payload ${path} must be a finite number`)
    return
  }
  if (typeof value === "string") {
    if (value.length > MAX_STRING) throw new Error(`Event payload ${path} is longer than ${MAX_STRING} characters`)
    return
  }
  if (depth >= MAX_DEPTH) throw new Error(`Event payload ${path} is nested too deeply`)
  if (Array.isArray(value)) {
    value.forEach((v, i) => checkValue(v, `${path}[${i}]`, depth + 1))
    return
  }
  checkObject(value, path, depth + 1)
}

function checkObject(obj: EventPayload, path: string, depth: number): void {
  for (const [key, value] of Object.entries(obj)) {
    if (!KEY_RE.test(key)) throw new Error(`Event payload key ${path}.${key} must be snake_case`)
    if (SECRET_KEY_RE.test(key)) throw new Error(`Event payload key ${path}.${key} looks like a secret`)
    checkValue(value, `${path}.${key}`, depth)
  }
}

/** Throws when the event breaks the catalog rules; the database repeats the structural checks. */
export function validatePublishInput(input: PublishInput): void {
  if (!EVENT_TYPE_RE.test(input.type) || input.type.length > 80) throw new Error(`Invalid event type: ${input.type}`)
  if (input.idempotencyKey.length < 1 || input.idempotencyKey.length > 200) {
    throw new Error("Idempotency key must be 1–200 characters")
  }
  for (const [name, id] of [
    ["restaurantId", input.restaurantId],
    ["branchId", input.branchId],
    ["subjectId", input.subjectId],
    ["actor.id", input.actor?.id],
  ] as const) {
    if (id != null && !UUID_RE.test(id)) throw new Error(`${name} must be a UUID`)
  }
  if (input.actor && input.actor.type !== "system" && !input.actor.id) throw new Error("A non-system actor needs an id")
  const payload = input.payload ?? {}
  checkObject(payload, "payload", 0)
  if (new TextEncoder().encode(JSON.stringify(payload)).length > MAX_BYTES) {
    throw new Error(`Event payload is larger than ${MAX_BYTES} bytes`)
  }
}
