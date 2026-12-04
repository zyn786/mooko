import "server-only"
import { createClient } from "@/lib/supabase/server"
import { parsePlanUsage, type PlanUsage } from "./limits"

export type BillingData = {
  /** Server timestamp (ms) at fetch time, for days-remaining math without client Date.now(). */
  now: number
  subscription: {
    id: string
    status: string
    trialStartedAt: string | null
    trialEndsAt: string | null
    currentPeriodStart: string | null
    currentPeriodEnd: string | null
    priceSnapshotMinor: number | null
    priceSnapshotCurrency: string | null
    planName: string | null
  } | null
  payments: {
    id: string
    status: string
    amountMinor: number
    currency: string
    transactionReference: string
    paymentDate: string | null
    submittedAt: string
    reviewedAt: string | null
    rejectionReason: string | null
    planName: string | null
    methodName: string | null
  }[]
  plans: {
    id: string
    name: string
    description: string | null
    priceMinor: number
    priceYearlyMinor: number | null
    currency: string
    billingPeriod: string
    features: string[]
  }[]
  methods: {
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
  }[]
}

/** Owner billing data, RLS-scoped (owner or super_admin only). */
export async function getBillingData(restaurantId: string): Promise<BillingData> {
  const supabase = await createClient()
  const [subs, payments, plans, methods] = await Promise.all([
    supabase
      .from("restaurant_subscriptions")
      .select("*, plan:plans(name)")
      .eq("restaurant_id", restaurantId)
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("subscription_payments")
      .select("*, plan:plans(name), payment_method:payment_methods(name)")
      .eq("restaurant_id", restaurantId)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase.from("plans").select("*").eq("is_active", true).order("sort_order"),
    supabase.from("payment_methods").select("*").eq("is_active", true).order("sort_order"),
  ])
  if (subs.error) throw new Error(`Failed to load subscription: ${subs.error.message}`)
  if (payments.error) throw new Error(`Failed to load payments: ${payments.error.message}`)
  if (plans.error) throw new Error(`Failed to load plans: ${plans.error.message}`)
  if (methods.error) throw new Error(`Failed to load payment methods: ${methods.error.message}`)

  const current = subs.data[0] ?? null
  return {
    now: Date.now(),
    subscription: current
      ? {
          id: current.id,
          status: current.status,
          trialStartedAt: current.trial_started_at,
          trialEndsAt: current.trial_ends_at,
          currentPeriodStart: current.current_period_start,
          currentPeriodEnd: current.current_period_end,
          priceSnapshotMinor: current.price_snapshot_minor,
          priceSnapshotCurrency: current.price_snapshot_currency,
          planName: current.plan?.name ?? null,
        }
      : null,
    payments: (payments.data ?? []).map((p) => ({
      id: p.id,
      status: p.status,
      amountMinor: p.amount_minor,
      currency: p.currency,
      transactionReference: p.transaction_reference,
      paymentDate: p.payment_date,
      submittedAt: p.submitted_at,
      reviewedAt: p.reviewed_at,
      rejectionReason: p.rejection_reason,
      planName: p.plan?.name ?? null,
      methodName: p.payment_method?.name ?? null,
    })),
    // Free plans (the trial plan) cannot be bought; only priced options are listed.
    plans: (plans.data ?? [])
      .filter((p) => !p.contact_sales && (p.price_minor > 0 || (p.price_yearly_minor ?? 0) > 0))
      .map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        priceMinor: p.price_minor,
        priceYearlyMinor: p.price_yearly_minor,
        currency: p.currency,
        billingPeriod: p.billing_period,
        features: p.features ?? [],
      })),
    methods: (methods.data ?? []).map((m) => ({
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
    })),
  }
}

/** Used vs allowed per limit kind (RPC re-checks membership). Null if it can't be read. */
export async function getPlanUsage(restaurantId: string): Promise<PlanUsage | null> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc("plan_usage", { p_restaurant: restaurantId })
  if (error) {
    console.error("[plan_usage]", error.code, error.message)
    return null
  }
  return parsePlanUsage(data)
}
