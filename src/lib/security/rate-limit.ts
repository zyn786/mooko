import "server-only"
import { isProduction } from "@/config/server-env"
import { createAdminClient } from "@/lib/supabase/admin"

let warned = false

/**
 * Fixed-window rate limit backed by Postgres (`public.rate_limit_hit`, service role).
 * Returns true when the action is allowed. Fails closed in production if the
 * limiter is unavailable.
 */
export async function rateLimit(bucket: string, limit: number, windowSeconds: number) {
  const admin = createAdminClient()
  if (!admin) {
    if (isProduction) return false
    if (!warned) {
      console.warn("[rate-limit] SUPABASE_SERVICE_ROLE_KEY not set: rate limiting disabled (dev only)")
      warned = true
    }
    return true
  }
  const { data, error } = await admin.rpc("rate_limit_hit", {
    p_bucket: bucket,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  })
  if (error) {
    console.error("[rate-limit] check failed", error.message)
    return !isProduction
  }
  return data === true
}
