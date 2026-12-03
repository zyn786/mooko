import "server-only"
import { createAdminClient } from "@/lib/supabase/admin"
import { sendBillingEmail, type BillingEmail } from "./emails"

export type NotificationKind = BillingEmail["kind"]

/**
 * Deduped notification send (spec §10): the unique (restaurant, kind, key) row
 * in subscription_notifications makes every reminder/payment email fire exactly
 * once, even under concurrent cron runs.
 */
export async function notifyRestaurantOwner(
  restaurantId: string,
  email: BillingEmail,
  dedupeKey: string,
): Promise<boolean> {
  const admin = createAdminClient()
  if (!admin) return false

  // Claim the slot first; a duplicate insert means someone already sent it.
  const { error: claimError } = await admin.from("subscription_notifications").insert({
    restaurant_id: restaurantId,
    kind: email.kind,
    dedupe_key: dedupeKey,
  })
  if (claimError) {
    if (claimError.code === "23505") return false // already sent
    console.error("[billing-email] dedupe claim failed", claimError.message)
    return false
  }

  const { data: owners, error: ownerError } = await admin
    .from("restaurant_members")
    .select("profiles!restaurant_members_user_id_fkey(email)")
    .eq("restaurant_id", restaurantId)
    .eq("role", "owner")
    .eq("status", "active")
  if (ownerError || !owners?.length) {
    console.error("[billing-email] owner lookup failed", ownerError?.message)
    return false
  }

  let sent = false
  for (const o of owners) {
    const to = o.profiles?.email
    if (!to) continue
    if (await sendBillingEmail(to, email)) sent = true
  }
  return sent
}

/**
 * Alerts every platform admin (SUPER_ADMIN) about a new payment to verify.
 * Deduped the same way as owner emails, keyed by restaurant + payment id.
 */
export async function notifyPlatformAdmins(
  restaurantId: string,
  email: Extract<BillingEmail, { kind: "admin_payment_submitted" }>,
): Promise<boolean> {
  const admin = createAdminClient()
  if (!admin) return false

  const { error: claimError } = await admin.from("subscription_notifications").insert({
    restaurant_id: restaurantId,
    kind: email.kind,
    dedupe_key: email.paymentId,
  })
  if (claimError) {
    if (claimError.code !== "23505") console.error("[billing-email] admin dedupe claim failed", claimError.message)
    return false
  }

  const { data: roles, error: rolesError } = await admin.from("user_roles").select("user_id").eq("role", "super_admin")
  if (rolesError || !roles?.length) {
    if (rolesError) console.error("[billing-email] admin lookup failed", rolesError.message)
    return false
  }
  const { data: profiles, error: profilesError } = await admin
    .from("profiles")
    .select("email")
    .in(
      "id",
      roles.map((r) => r.user_id),
    )
  if (profilesError) {
    console.error("[billing-email] admin profile lookup failed", profilesError.message)
    return false
  }

  let sent = false
  for (const p of profiles ?? []) {
    if (p.email && (await sendBillingEmail(p.email, email))) sent = true
  }
  return sent
}
