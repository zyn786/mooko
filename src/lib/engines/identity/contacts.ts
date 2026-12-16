import "server-only"
import { createAdminClient } from "@/lib/supabase/admin"

/**
 * Identity read API for other engines (Notification): consent checks and who to email. Service
 * role only; never called from a client.
 */

function admin() {
  const client = createAdminClient()
  if (!client) throw new Error("Identity engine needs SUPABASE_SERVICE_ROLE_KEY")
  return client
}

/** consents.has: an active consent of this type (per restaurant for marketing types). */
export async function customerHasConsent(
  customerId: string,
  type: "push" | "whatsapp_marketing" | "profile_data" | "email_marketing",
  restaurantId: string | null,
): Promise<boolean> {
  const { data, error } = await admin().rpc("identity_customer_has_consent", {
    p_customer: customerId,
    p_type: type,
    // null = a platform-wide consent; the generated types don't mark the argument nullable.
    p_restaurant: restaurantId as string,
  })
  if (error) throw new Error(`Failed to check consent: ${error.message}`)
  return data === true
}

export type OwnerContacts = {
  restaurantName: string
  timeZone: string
  owners: { userId: string; email: string; name: string | null }[]
}

/** Active owners with an email address. Null when the restaurant doesn't exist. */
export async function getOwnerContacts(restaurantId: string): Promise<OwnerContacts | null> {
  const { data, error } = await admin().rpc("identity_owner_contacts", { p_restaurant: restaurantId })
  if (error) throw new Error(`Failed to load owner contacts: ${error.message}`)
  const d = data as { restaurant_name: string; time_zone: string; owners: { user_id: string; email: string; name: string | null }[] } | null
  if (!d) return null
  return {
    restaurantName: d.restaurant_name,
    timeZone: d.time_zone,
    owners: d.owners.map((o) => ({ userId: o.user_id, email: o.email, name: o.name })),
  }
}

export type PinLockDetails = { staffName: string; deviceLabel: string; branchName: string }

export async function getPinLockDetails(memberId: string, deviceId: string | null): Promise<PinLockDetails | null> {
  const { data, error } = await admin().rpc("identity_pin_lock_details", {
    p_member: memberId,
    p_device: deviceId ?? "00000000-0000-0000-0000-000000000000",
  })
  if (error) throw new Error(`Failed to load PIN lock details: ${error.message}`)
  const d = data as { staff_name: string; device_label: string; branch_name: string } | null
  return d ? { staffName: d.staff_name, deviceLabel: d.device_label, branchName: d.branch_name } : null
}

// --- Broadcasts (M9) ---------------------------------------------------------------------------

/** A guest with a marketing consent for one restaurant: which channels, and the birth month. */
export type MarketingContact = { customerId: string; push: boolean; email: boolean; birthMonth: number | null }

/** Guests who said yes to offers from this restaurant by push or email (flags, never addresses). */
export async function getMarketingAudience(restaurantId: string): Promise<MarketingContact[]> {
  const { data, error } = await admin().rpc("identity_marketing_audience", { p_restaurant: restaurantId })
  if (error) throw new Error(`Failed to load the marketing audience: ${error.message}`)
  return (data ?? []).map((r) => ({ customerId: r.customer_id, push: r.push, email: r.email, birthMonth: r.birth_month }))
}

/**
 * Just before a broadcast message goes out: does the guest still want offers from the restaurant
 * on this channel, and (email) where to. Null email for push.
 */
export async function getBroadcastContact(
  customerId: string,
  restaurantId: string,
  channel: "push" | "email",
): Promise<{ allowed: boolean; email: string | null }> {
  const { data, error } = await admin().rpc("identity_broadcast_contact", {
    p_customer: customerId,
    p_restaurant: restaurantId,
    p_channel: channel,
  })
  if (error) throw new Error(`Failed to check the broadcast contact: ${error.message}`)
  const d = data as { allowed?: boolean; email?: string | null } | null
  return { allowed: d?.allowed === true, email: d?.email ?? null }
}

/** One-tap unsubscribe: revokes the restaurant's marketing consent for one channel. */
export async function revokeMarketingConsent(
  customerId: string,
  restaurantId: string,
  type: "push" | "email_marketing",
): Promise<boolean> {
  const { data, error } = await admin().rpc("identity_revoke_marketing_consent", {
    p_customer: customerId,
    p_restaurant: restaurantId,
    p_type: type,
  })
  if (error) throw new Error(`Failed to unsubscribe: ${error.message}`)
  return data === true
}