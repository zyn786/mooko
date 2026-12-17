import "server-only"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"

export const PAYMENT_STATUSES = ["pending", "under_review", "approved", "rejected", "cancelled"] as const
export type PaymentFilter = { status: "current" | "all" | (typeof PAYMENT_STATUSES)[number]; page: number }

export type AdminPaymentRow = {
  id: string
  status: string
  amountMinor: number
  currency: string
  billingInterval: string
  transactionReference: string
  paymentDate: string | null
  submittedAt: string
  reviewedAt: string | null
  rejectionReason: string | null
  internalNote: string | null
  submitterNote: string | null
  proofStoragePath: string | null
  restaurant: { id: string; name: string; slug: string } | null
  owner: { id: string; email: string; fullName: string | null } | null
  plan: { id: string; name: string; billingPeriod: string } | null
  method: { id: string; name: string } | null
}

type OwnerMap = Map<string, { id: string; email: string; fullName: string | null }>

async function loadOwners(restaurantIds: string[]): Promise<OwnerMap> {
  const map: OwnerMap = new Map()
  if (restaurantIds.length === 0) return map
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("restaurant_members")
    .select("restaurant_id, profiles!restaurant_members_user_id_fkey(id, email, full_name)")
    .in("restaurant_id", restaurantIds)
    .eq("role", "owner")
    .eq("status", "active")
  if (error) {
    console.error("[payments] owners lookup failed", error.message)
    return map
  }
  for (const m of data ?? []) {
    const p = m.profiles
    if (p && !map.has(m.restaurant_id)) map.set(m.restaurant_id, { id: p.id, email: p.email, fullName: p.full_name })
  }
  return map
}

/** Whether any payment was ever submitted: the status pills show only once one exists (UX audit Step 15). */
export async function hasAnyPaymentForAdmin(): Promise<boolean> {
  const supabase = await createClient()
  const { count, error } = await supabase.from("subscription_payments").select("id", { count: "exact", head: true })
  if (error) throw new Error(`Failed to count payments: ${error.message}`)
  return (count ?? 0) > 0
}

export async function listPaymentsForAdmin(
  filter: PaymentFilter,
  pageSize: number,
): Promise<{ rows: AdminPaymentRow[]; total: number }> {
  const supabase = await createClient()
  const from = (filter.page - 1) * pageSize

  let q = supabase
    .from("subscription_payments")
    .select(
      "*, restaurant:restaurants(id, name, slug), plan:plans(id, name, billing_period), payment_method:payment_methods(id, name)",
      {
        count: "exact",
      },
    )
    .order("created_at", { ascending: false })
    .range(from, from + pageSize - 1)
  if (filter.status === "current") {
    q = q.in("status", ["pending", "under_review"])
  } else if (filter.status !== "all") {
    q = q.eq("status", filter.status)
  }
  const { data, error, count } = await q
  if (error) throw new Error(`Failed to load payments: ${error.message}`)

  const owners = await loadOwners((data ?? []).map((p) => p.restaurant?.id).filter(Boolean) as string[])
  const rows: AdminPaymentRow[] = (data ?? []).map((p) => ({
    id: p.id,
    status: p.status,
    amountMinor: p.amount_minor,
    currency: p.currency,
    billingInterval: p.billing_interval,
    transactionReference: p.transaction_reference,
    paymentDate: p.payment_date,
    submittedAt: p.submitted_at,
    reviewedAt: p.reviewed_at,
    rejectionReason: p.rejection_reason,
    internalNote: p.internal_note,
    submitterNote: p.submitter_note,
    proofStoragePath: p.proof_storage_path,
    restaurant: p.restaurant ? { id: p.restaurant.id, name: p.restaurant.name, slug: p.restaurant.slug } : null,
    owner: (p.restaurant ? owners.get(p.restaurant.id) : undefined) ?? null,
    plan: p.plan ? { id: p.plan.id, name: p.plan.name, billingPeriod: p.plan.billing_period } : null,
    method: p.payment_method ? { id: p.payment_method.id, name: p.payment_method.name } : null,
  }))
  return { rows, total: count ?? rows.length }
}

export async function getPaymentForAdmin(id: string): Promise<AdminPaymentRow | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("subscription_payments")
    .select(
      "*, restaurant:restaurants(id, name, slug), plan:plans(id, name, billing_period), payment_method:payment_methods(id, name)",
    )
    .eq("id", id)
    .maybeSingle()
  if (error) throw new Error(`Failed to load payment: ${error.message}`)
  if (!data) return null
  const owners = await loadOwners(data.restaurant ? [data.restaurant.id] : [])
  return {
    id: data.id,
    status: data.status,
    amountMinor: data.amount_minor,
    currency: data.currency,
    billingInterval: data.billing_interval,
    transactionReference: data.transaction_reference,
    paymentDate: data.payment_date,
    submittedAt: data.submitted_at,
    reviewedAt: data.reviewed_at,
    rejectionReason: data.rejection_reason,
    internalNote: data.internal_note,
    submitterNote: data.submitter_note,
    proofStoragePath: data.proof_storage_path,
    restaurant: data.restaurant ? { id: data.restaurant.id, name: data.restaurant.name, slug: data.restaurant.slug } : null,
    owner: (data.restaurant ? owners.get(data.restaurant.id) : undefined) ?? null,
    plan: data.plan ? { id: data.plan.id, name: data.plan.name, billingPeriod: data.plan.billing_period } : null,
    method: data.payment_method ? { id: data.payment_method.id, name: data.payment_method.name } : null,
  }
}

export type AdminPaymentMethod = {
  id: string
  name: string
  provider: string | null
  accountHolder: string | null
  bankName: string | null
  accountNumber: string | null
  iban: string | null
  walletNumber: string | null
  instructions: string | null
  currency: string
  isActive: boolean
  sortOrder: number
  payments: number
}

/** All payment methods (incl. inactive) + how many payments reference each. */
export async function listPaymentMethodsForAdmin(): Promise<AdminPaymentMethod[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.from("payment_methods").select("*, subscription_payments(count)").order("sort_order")
  if (error) throw new Error(`Failed to load payment methods: ${error.message}`)
  return (data ?? []).map((m) => ({
    id: m.id,
    name: m.name,
    provider: m.provider,
    accountHolder: m.account_holder,
    bankName: m.bank_name,
    accountNumber: m.account_number,
    iban: m.iban,
    walletNumber: m.wallet_number,
    instructions: m.instructions,
    currency: m.currency,
    isActive: m.is_active,
    sortOrder: m.sort_order,
    payments: (m.subscription_payments as unknown as { count: number }[])?.[0]?.count ?? 0,
  }))
}

/** 60-second signed URL for the private proof file (admins only; spec §6). */
export async function getPaymentProofUrl(path: string): Promise<string | null> {
  const admin = createAdminClient()
  if (!admin) return null
  const { data, error } = await admin.storage.from("payment-proofs").createSignedUrl(path, 60)
  if (error || !data?.signedUrl) {
    console.error("[payments] proof signed url failed", error?.message)
    return null
  }
  return data.signedUrl
}
