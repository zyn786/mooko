import "server-only"
import { isProduction } from "@/config/server-env"
import { createAdminClient } from "@/lib/supabase/admin"

let warned = false

/**
 * Fixed-window rate limit backed by Postgres (`public.rate_limit_hit`, service role).
 * Returns true when the action is allowed. Fails closed in production if the
 * limiter is unavailable, unless `failOpen` is set: use that only for read-only
 * paths where blocking is worse than skipping the limit (QR scans must keep working
 * even if the limiter's table or function breaks).
 */
export async function rateLimit(
  bucket: string,
  limit: number,
  windowSeconds: number,
  { failOpen = false }: { failOpen?: boolean } = {},
) {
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
    return failOpen || !isProduction
  }
  return data === true
}
