import type { EventHandler } from "./types"

export const EVENT_TYPE_RE = /^[a-z][a-z_]*(\.[a-z][a-z_]*)+$/
/** `<engine>.<handler>`, e.g. `loyalty.onOrderPaid`. Same rule as event_subscriptions.handler. */
export const HANDLER_NAME_RE = /^[a-z][a-z_]*\.[A-Za-z][A-Za-z0-9_]*$/

/**
 * Handler implementations by (event type, handler name). Which handler receives which event
 * is config (rows in event_subscriptions, added by each engine's migration); this registry only
 * maps those names to code. A delivery whose handler is not registered fails and is retried.
 */
export function createRegistry() {
  const handlers = new Map<string, EventHandler>()
  const key = (type: string, handler: string) => `${type}|${handler}`

  return {
    subscribe(type: string, handlerName: string, fn: EventHandler) {
      if (!EVENT_TYPE_RE.test(type)) throw new Error(`Invalid event type: ${type}`)
      if (!HANDLER_NAME_RE.test(handlerName)) throw new Error(`Invalid handler name: ${handlerName}`)
      const existing = handlers.get(key(type, handlerName))
      if (existing && existing !== fn) throw new Error(`Handler ${handlerName} is already subscribed to ${type}`)
      handlers.set(key(type, handlerName), fn)
    },
    get(type: string, handlerName: string): EventHandler | undefined {
      return handlers.get(key(type, handlerName))
    },
  }
}

export type EventRegistry = ReturnType<typeof createRegistry>
