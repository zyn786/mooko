import "server-only"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { publicEnv } from "@/config/env"
import type { Database } from "@/types/database"
import { sessionCookieOptions, timedFetch } from "./options"
import { requestId } from "./request-id"

/**
 * Request-scoped Supabase client acting as the signed-in user (RLS applies).
 * Reads cookies, so callers must render behind <Suspense> under Cache Components.
 */
export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient<Database>(publicEnv.NEXT_PUBLIC_SUPABASE_URL, publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookieOptions: sessionCookieOptions,
    global: { fetch: timedFetch, headers: { "x-request-id": requestId() } },
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // The proxy refreshes the session, so this is safe to ignore.
        }
      },
    },
  })
}
