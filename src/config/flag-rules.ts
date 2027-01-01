/**
 * V2 flag rules without the "server-only" guard, so next.config.ts and the proxy read flags exactly
 * as the app does. App code imports `@/config/flags` (server-only), which re-exports these.
 * A flag is on only when its value is exactly "on" (after trim) and every flag it needs is on.
 */
export const V2_FLAGS = ["EVENTS", "IDENTITY", "CUSTOMERS", "LOYALTY", "NOTIFICATIONS", "ANALYTICS", "ORDERS", "BROADCASTS", "AI_PICKS"] as const
export type V2Flag = (typeof V2_FLAGS)[number]

/**
 * Engines that only work with another engine on (identity publishes events). CUSTOMERS is the
 * customer half of the identity engine (M4), switched separately so counter staff (M3) can go
 * live before the WhatsApp number exists. LOYALTY needs the counter (IDENTITY) and customers.
 * NOTIFICATIONS reacts to events; the messages it sends exist only while their engines are on.
 * ANALYTICS reads only the event log; guest numbers appear once CUSTOMERS and LOYALTY publish.
 * ORDERS needs the counter (IDENTITY) for staff and CUSTOMERS: placing an order creates the
 * guest profile (owner decision 2026-12-17). BROADCASTS sends through the notification engine to
 * guests who gave a restaurant marketing consent (M9, owner approval 2026-12-17: push and email).
 * AI_PICKS lets guests type a wish in "Help me choose" (owner request 2027-01-01); it needs no engine.
 */
const REQUIRES: Partial<Record<V2Flag, V2Flag[]>> = {
  IDENTITY: ["EVENTS"],
  CUSTOMERS: ["EVENTS"],
  LOYALTY: ["EVENTS", "IDENTITY", "CUSTOMERS"],
  NOTIFICATIONS: ["EVENTS"],
  ANALYTICS: ["EVENTS"],
  ORDERS: ["EVENTS", "IDENTITY", "CUSTOMERS"],
  BROADCASTS: ["EVENTS", "CUSTOMERS", "NOTIFICATIONS"],
}

export function isV2Enabled(flag: V2Flag, env: Record<string, string | undefined> = process.env): boolean {
  if (env[`V2_${flag}`]?.trim() !== "on") return false
  return (REQUIRES[flag] ?? []).every((dep) => isV2Enabled(dep, env))
}
