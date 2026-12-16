import "server-only"

/**
 * V2 feature flags. Each V2 engine ships behind `V2_<ENGINE>`, default off. With every flag
 * off, V1 behaves exactly as before: no V2 UI is rendered and no V2 route is served.
 * A flag is on only when its value is exactly "on" (see .env.example and `pnpm check:env`).
 */
export const V2_FLAGS = ["EVENTS", "IDENTITY", "CUSTOMERS", "LOYALTY", "NOTIFICATIONS", "ANALYTICS", "ORDERS", "BROADCASTS"] as const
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
