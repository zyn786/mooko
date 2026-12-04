"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { type ActionResult, zodFieldErrors } from "@/lib/action-result"
import { friendlyDbError } from "@/lib/errors"
import { invalidatePublicRestaurant } from "@/features/public-page/invalidate"
import { createClient } from "@/lib/supabase/server"
import { requireAdminAal2 } from "@/features/super-admin/guard"
import { notifyRestaurantOwner } from "./notify"

const reviewSchema = z.object({
  paymentId: z.uuid(),
  approve: z.boolean(),
  reason: z.string().trim().max(500).optional().or(z.literal("")),
})

/**
 * SUPER_ADMIN approves/rejects a payment verification request (spec §6).
 * Approve → atomic RPC cancels the current subscription and activates a new period,
 * then the public cache is invalidated so the restaurant's links work again immediately.
 */
export async function reviewPaymentAction(input: unknown): Promise<ActionResult> {
  const admin = await requireAdminAal2()
  if (!admin) return { ok: false, error: "Admin verification required." }
  const parsed = reviewSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  const { paymentId, approve, reason } = parsed.data

  const supabase = await createClient()
  const { data: outcome, error } = await supabase.rpc("admin_review_payment", {
    p_id: paymentId,
    p_approve: approve,
    p_reason: reason || undefined,
  })
  if (error) {
    if (error.message === "already_reviewed") return { ok: false, error: "This payment was already reviewed." }
    if (error.message === "reason_required") return { ok: false, error: "A rejection reason is required." }
    return { ok: false, error: friendlyDbError(error, "admin.payments") }
  }

  // Reactivation: drop cached public pages for this restaurant immediately (spec §2).
  const { data: pay } = await supabase
    .from("subscription_payments")
    .select("restaurant_id, transaction_reference, plan:plans(name), restaurants(name)")
    .eq("id", paymentId)
    .maybeSingle()
  if (pay?.restaurant_id) {
    const { data: restaurant } = await supabase.from("restaurants").select("slug").eq("id", pay.restaurant_id).maybeSingle()
    await invalidatePublicRestaurant(pay.restaurant_id, [restaurant?.slug])

    // Owner emails (spec §10), deduped by payment id + event kind.
    const name = (pay.restaurants as { name: string } | null)?.name ?? "Your restaurant"
    const plan = (pay.plan as { name: string } | null)?.name ?? "chosen plan"
    if (approve) {
      notifyRestaurantOwner(pay.restaurant_id, { kind: "payment_approved", plan, name }, paymentId).catch(() => undefined)
      const { data: sub } = await supabase
        .from("restaurant_subscriptions")
        .select("current_period_end")
        .eq("restaurant_id", pay.restaurant_id)
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
      const renewed = outcome === "renewed"
      notifyRestaurantOwner(
        pay.restaurant_id,
        {
          kind: renewed ? "subscription_renewed" : "subscription_activated",
          plan,
          until: new Date(sub?.current_period_end ?? Date.now()),
          name,
        },
        `${renewed ? "renewed" : "activated"}:${paymentId}`,
      ).catch(() => undefined)
    } else {
      notifyRestaurantOwner(
        pay.restaurant_id,
        { kind: "payment_rejected", reason: reason || "See your billing page for details.", name },
        `rejected:${paymentId}`,
      ).catch(() => undefined)
    }
  }

  revalidatePath("/super-admin/payments")
  revalidatePath(`/super-admin/payments/${paymentId}`)
  const message = !approve
    ? "Payment rejected."
    : outcome === "renewed"
      ? "Payment approved — subscription renewed."
      : "Payment approved — subscription activated."
  return { ok: true, message }
}

export async function startReviewAction(input: unknown): Promise<ActionResult> {
  const admin = await requireAdminAal2()
  if (!admin) return { ok: false, error: "Admin verification required." }
  const parsed = z.object({ paymentId: z.uuid() }).safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  const supabase = await createClient()
  const { error } = await supabase.rpc("admin_start_payment_review", { p_id: parsed.data.paymentId })
  if (error) {
    if (error.message === "already_reviewed") return { ok: false, error: "This payment was already reviewed." }
    return { ok: false, error: friendlyDbError(error, "admin.payments") }
  }
  revalidatePath("/super-admin/payments")
  revalidatePath(`/super-admin/payments/${parsed.data.paymentId}`)
  return { ok: true, message: "Marked as under review." }
}

export async function notePaymentAction(input: unknown): Promise<ActionResult> {
  const admin = await requireAdminAal2()
  if (!admin) return { ok: false, error: "Admin verification required." }
  const parsed = z.object({ paymentId: z.uuid(), note: z.string().trim().max(1000) }).safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  const supabase = await createClient()
  const { error } = await supabase.rpc("admin_note_payment", { p_id: parsed.data.paymentId, p_note: parsed.data.note })
  if (error) return { ok: false, error: friendlyDbError(error, "admin.payments") }
  revalidatePath(`/super-admin/payments/${parsed.data.paymentId}`)
  return { ok: true, message: "Note saved." }
}

const optionalText = (max: number, label: string) =>
  z.string().trim().max(max, `${label} can be at most ${max} characters.`).optional().or(z.literal(""))

const methodSchema = z.object({
  // New methods are submitted with an empty id; treat that as "create".
  id: z
    .union([z.uuid(), z.literal("")])
    .optional()
    .transform((v) => v || undefined),
  name: z.string().trim().min(2, "Give the method a name, e.g. Bank transfer.").max(80, "Keep the name under 80 characters."),
  provider: optionalText(60, "Provider"),
  accountHolder: optionalText(120, "Account holder"),
  bankName: optionalText(120, "Bank name"),
  accountNumber: optionalText(80, "Account number"),
  iban: optionalText(80, "IBAN"),
  walletNumber: optionalText(80, "Wallet number"),
  instructions: optionalText(1000, "Instructions"),
  // The input shows uppercase via CSS only; normalise what was actually typed.
  currency: z
    .string()
    .trim()
    .transform((s) => s.toUpperCase())
    .pipe(z.string().regex(/^[A-Z]{3}$/, "Use a 3-letter currency code, e.g. PKR.")),
  isActive: z.boolean(),
  sortOrder: z.coerce
    .number({ error: "Display order must be a whole number." })
    .int("Display order must be a whole number.")
    .min(0, "Display order can't be negative.")
    .max(10000, "Display order can be at most 10,000."),
})

/** SUPER_ADMIN configures a manual payment method (spec §4). */
export async function savePaymentMethodAction(input: unknown): Promise<ActionResult> {
  const admin = await requireAdminAal2()
  if (!admin) return { ok: false, error: "Admin verification required." }
  const parsed = methodSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  }
  const d = parsed.data
  if (!d.accountNumber && !d.iban && !d.walletNumber) {
    const msg = "Add an account number, IBAN or wallet number."
    return { ok: false, error: msg, fieldErrors: { accountNumber: msg, iban: msg, walletNumber: msg } }
  }
  const supabase = await createClient()
  const { error } = await supabase.rpc("admin_save_payment_method", {
    p_id: d.id ?? undefined,
    p_name: d.name,
    p_provider: d.provider || undefined,
    p_account_holder: d.accountHolder || undefined,
    p_bank_name: d.bankName || undefined,
    p_account_number: d.accountNumber || undefined,
    p_iban: d.iban || undefined,
    p_wallet_number: d.walletNumber || undefined,
    p_instructions: d.instructions || undefined,
    p_currency: d.currency,
    p_is_active: d.isActive,
    p_sort_order: d.sortOrder,
  })
  if (error) return { ok: false, error: friendlyDbError(error, "admin.payment-method") }
  revalidatePath("/super-admin/payment-settings")
  return { ok: true, message: d.id ? "Payment method saved." : "Payment method added." }
}

/** Delete is blocked by FK when any payment references the method (spec §4). */
export async function deletePaymentMethodAction(input: unknown): Promise<ActionResult> {
  const admin = await requireAdminAal2()
  if (!admin) return { ok: false, error: "Admin verification required." }
  const parsed = z.object({ id: z.uuid() }).safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  const supabase = await createClient()
  const { error } = await supabase.rpc("admin_delete_payment_method", { p_id: parsed.data.id })
  if (error) {
    if (error.code === "23503") return { ok: false, error: "This method has payment history — deactivate it instead." }
    return { ok: false, error: friendlyDbError(error, "admin.payment-method") }
  }
  revalidatePath("/super-admin/payment-settings")
  return { ok: true, message: "Payment method removed." }
}
