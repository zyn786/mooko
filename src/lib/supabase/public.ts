import "server-only"
import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import { publicEnv } from "@/config/env"
import type { Database } from "@/types/database"
import { timedFetch } from "./options"

/**
 * Cookieless client acting as `anon`. Safe inside `"use cache"` functions because it
 * never reads the request. Only returns data RLS exposes to the public.
 */
export function createPublicClient() {
  return createSupabaseClient<Database>(publicEnv.NEXT_PUBLIC_SUPABASE_URL, publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: timedFetch },
  })
}
