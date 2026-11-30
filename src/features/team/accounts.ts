import "server-only"
import { createAdminClient } from "@/lib/supabase/admin"

/**
 * Returns the user id for an email, creating an invite-only account if needed.
 * Uses the service role, so callers MUST authorise the request first.
 * The account grants nothing by itself: access comes from membership rows, which are
 * activated only after the person signs in with an emailed code.
 */
export async function ensureAccountForEmail(
  email: string,
  fullName?: string,
): Promise<{ userId: string } | { error: string }> {
  const admin = createAdminClient()
  if (!admin) return { error: "Invitations are not configured (missing service key)." }

  const { data: existing, error: lookupError } = await admin
    .from("profiles")
    .select("id")
    .eq("email", email)
    .maybeSingle()
  if (lookupError) {
    console.error("[team] profile lookup failed", lookupError.message)
    return { error: "Could not look up that email. Try again." }
  }
  if (existing) return { userId: existing.id }

  const { data, error } = await admin.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: fullName ? { full_name: fullName } : {},
  })
  if (error || !data.user) {
    console.error("[team] createUser failed", error?.code, error?.message)
    return { error: "Could not create the invitation. Try again." }
  }
  return { userId: data.user.id }
}
