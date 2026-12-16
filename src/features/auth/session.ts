import "server-only"
import { cache } from "react"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import { isHiddenStaffEmail } from "@/lib/engines/identity"
import { createClient } from "@/lib/supabase/server"

export type SessionUser = {
  id: string
  email: string | null
  /** Authenticator assurance level: "aal2" after MFA. */
  aal: "aal1" | "aal2"
}

/**
 * Data Access Layer entry point. Verifies the JWT (getClaims validates the
 * signature) and returns a narrow user, or null. Deduplicated per request.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  // Session checks are per request: keep them out of any prerender/prefetch pass
  // (Supabase reads the current time while validating the token).
  await connection()
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getClaims()
  const claims = data?.claims
  if (error || !claims?.sub) return null
  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
    aal: claims.aal === "aal2" ? "aal2" : "aal1",
  }
})

export async function requireUser(next = "/dashboard"): Promise<SessionUser> {
  const user = await getSessionUser()
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`)
  // Counter staff (V2) sign in as hidden users; their only screen is the counter.
  if (isHiddenStaffEmail(user.email)) redirect("/staff")
  return user
}
