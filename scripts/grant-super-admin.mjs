// Grants the Mooko super_admin platform role to an email address.
// Creates an invite-only account if the email has none. Uses the service-role key,
// so run it only on a trusted machine:
//
//   pnpm admin:grant you@example.com
//
// Super Admins must then sign in at /login and enrol an authenticator app (MFA).
import { createClient } from "@supabase/supabase-js"

const email = process.argv[2]?.trim().toLowerCase()
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Usage: pnpm admin:grant <email>")
  process.exit(1)
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !serviceKey) {
  console.error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set (.env.local).")
  process.exit(1)
}

const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })

let { data: profile, error } = await admin.from("profiles").select("id").eq("email", email).maybeSingle()
if (error) throw error

if (!profile) {
  const created = await admin.auth.admin.createUser({ email, email_confirm: true })
  if (created.error) throw created.error
  profile = { id: created.data.user.id }
  console.log(`Created account for ${email}`)
}

const { data: existing, error: roleError } = await admin
  .from("user_roles")
  .select("id")
  .eq("user_id", profile.id)
  .eq("role", "super_admin")
  .is("revoked_at", null)
  .maybeSingle()
if (roleError) throw roleError

if (existing) {
  console.log(`${email} is already a super admin.`)
} else {
  const { error: insertError } = await admin.from("user_roles").insert({ user_id: profile.id, role: "super_admin" })
  if (insertError) throw insertError
  const { error: auditError } = await admin.from("audit_logs").insert({
    actor_id: null,
    actor_role: "system",
    action: "admin.grant",
    target_type: "profile",
    target_id: profile.id,
    metadata: { via: "scripts/grant-super-admin.mjs" },
  })
  if (auditError) console.warn("Audit log write failed:", auditError.message)
  console.log(`Granted super_admin to ${email}. Sign in at /login and set up your authenticator app.`)
}
