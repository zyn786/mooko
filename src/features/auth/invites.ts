import "server-only"
import type { SupabaseClient } from "@supabase/supabase-js"
import type { Database } from "@/types/database"

/**
 * Activates team invitations for the just-signed-in user. Signing in with an email
 * code proves control of the invited address, so this is the acceptance step.
 * Failure must not block sign-in; it is retried on the next sign-in.
 */
export async function activatePendingInvites(supabase: SupabaseClient<Database>) {
  const { error } = await supabase.rpc("accept_pending_invites")
  if (error) console.error("[auth] accept_pending_invites failed", error.code, error.message)
}
