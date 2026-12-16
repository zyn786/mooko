import "server-only"
import { registerAnalyticsHandlers } from "@/lib/engines/analytics"
import { subscribe } from "@/lib/engines/events"
import { registerIdentityHandlers } from "@/lib/engines/identity"
import { registerLoyaltyHandlers } from "@/lib/engines/loyalty"
import { registerNotificationHandlers } from "@/lib/engines/notification"
import { registerOrderHandlers } from "@/lib/engines/order"

/**
 * Composition root for event handlers: every engine registers its handlers here, once per
 * process, before anything delivers events (the cron tick and after-response drains). Which
 * handler gets which event is config (event_subscriptions rows); this maps names to code.
 * Handlers are always registered and check their own flag, so a subscription row never turns
 * into a dead delivery just because a feature is switched off.
 */
let registered = false

export function registerAllHandlers(): void {
  if (registered) return
  registered = true
  registerIdentityHandlers(subscribe)
  registerLoyaltyHandlers(subscribe)
  registerNotificationHandlers(subscribe)
  registerAnalyticsHandlers(subscribe)
  registerOrderHandlers(subscribe)
}
