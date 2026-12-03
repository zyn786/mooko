import "server-only"
import { createAdminClient } from "@/lib/supabase/admin"

export type EntitlementState = "active" | "expired"

/**
 * Central entitlement check (spec §9): every public request validates independently.
 * Single source of truth is the `has_active_subscription` RPC (trialing within trial
 * window, or active/past_due within its current period). Fails closed: any error or
 * missing service client = expired.
 */
export async function getEntitlement(restaurantId: string): Promise<EntitlementState> {
  const admin = createAdminClient()
  if (!admin) return "expired"
  const { data, error } = await admin.rpc("has_active_subscription", { p_restaurant: restaurantId })
  if (error) {
    console.error("[entitlement] check failed", error.message)
    return "expired"
  }
  return data === true ? "active" : "expired"
}
