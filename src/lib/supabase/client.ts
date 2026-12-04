"use client"

import { createBrowserClient } from "@supabase/ssr"
import { publicEnv } from "@/config/env"
import type { Database } from "@/types/database"
import { sessionCookieOptions } from "./options"

export function createClient() {
  return createBrowserClient<Database>(publicEnv.NEXT_PUBLIC_SUPABASE_URL, publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookieOptions: sessionCookieOptions,
  })
}
