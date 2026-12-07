import "server-only"
import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import { publicEnv } from "@/config/env"
import { optionalServerEnv } from "@/config/server-env"
import type { Database } from "@/types/database"
import { timedFetch } from "./options"
import { requestId } from "./request-id"

/**
 * Service-role client. BYPASSES RLS. Use only in server code that has already
 * authorized the caller, for operations RLS cannot express (invites, rate limits,
 * auth admin). Returns null when the key is not configured.
 */
export function createAdminClient() {
  const key = optionalServerEnv("SUPABASE_SERVICE_ROLE_KEY")
  if (!key) return null
  return createSupabaseClient<Database>(publicEnv.NEXT_PUBLIC_SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: timedFetch, headers: { "x-request-id": requestId() } },
  })
}
