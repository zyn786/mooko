"use server"

import { revalidatePath } from "next/cache"
import { type ActionResult, zodFieldErrors } from "@/lib/action-result"
import { friendlyDbError } from "@/lib/errors"
import { parseMajorToMinor } from "@/lib/money"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { createClient } from "@/lib/supabase/server"
import { formatMoney } from "@/lib/money"
import { notifyPlatformAdmins, notifyRestaurantOwner } from "./notify"
import { paymentSchema } from "./schemas"

/** RPC error codes from submit_payment mapped to owner-facing messages. */
const SUBMIT_ERRORS: Record<string, { message: string; field?: string }> = {
  amount_mismatch: { message: "The amount must match the plan price exactly.", field: "amount" },
  currency_mismatch: { message: "This payment method doesn't accept this plan's currency. Choose another method." },
  invalid_interval: { message: "That billing option isn't available for this plan." },
  plan_not_purchasable: { message: "This plan can't be purchased. Choose another plan." },
  plan_not_found: { message: "This plan is no longer available. Refresh and choose again." },
  method_not_found: { message: "This payment method is no longer available. Refresh and choose again." },
  payment_pending: { message: "You already have a payment under review. Wait for the result before submitting again." },
  invalid_reference: { message: "Enter the transaction/reference ID.", field: "reference" },
  not_authorized: { message: "Only the restaurant owner can submit payments." },
}

/**
 * Owner submits a manual-payment verification request. Never activates anything —
 * status stays pending until a SUPER_ADMIN approves (spec §5/§7).
 */
export async function submitPaymentAction(input: unknown): Promise<ActionResult> {
  const access = await getRestaurantAccess(["owner"])
  if (access.kind !== "ok") {
    return { ok: false, error: "Only the restaurant owner can submit payments." }
  }
  const parsed = paymentSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  }
  const d = parsed.data
  if (d.restaurantId !== access.active.restaurant.id) {
    return { ok: false, error: "That isn't your restaurant." }
  }

  const minor = parseMajorToMinor(d.amount, 2)
  if (minor === null || minor <= 0) {
    return { ok: false, error: "Enter a valid amount.", fieldErrors: { amount: "Enter a valid amount." } }
  }

  const supabase = await createClient()
  const { data: id, error } = await supabase.rpc("submit_payment", {
    p_restaurant: d.restaurantId,
    p_plan: d.planId,
    p_method: d.methodId,
    p_amount: minor,
    p_currency: d.currency,
    p_reference: d.reference,
    p_payment_date: d.paymentDate || undefined,
    p_proof_path: d.proofPath || undefined,
    p_note: d.note || undefined,
    p_interval: d.interval,
  })
  if (error) {
    const known = SUBMIT_ERRORS[error.message]
    if (known) return { ok: false, error: known.message, fieldErrors: known.field ? { [known.field]: known.message } : undefined }
    if (error.code === "23505") {
      return { ok: false, error: "This transaction reference was already submitted." }
    }
    return { ok: false, error: friendlyDbError(error, "billing") }
  }

  // Confirmation email to the owner + alert to platform admins (spec §10); deduped by payment id.
  const [{ data: restaurant }, { data: plan }] = await Promise.all([
    supabase.from("restaurants").select("name").eq("id", d.restaurantId).maybeSingle(),
    supabase.from("plans").select("name").eq("id", d.planId).maybeSingle(),
  ])
  const paymentId = id
  if (paymentId && restaurant) {
    const amount = formatMoney(minor, d.currency)
    notifyRestaurantOwner(
      d.restaurantId,
      { kind: "payment_submitted", ref: d.reference, amount, name: restaurant.name },
      paymentId,
    ).catch(() => undefined)
    notifyPlatformAdmins(d.restaurantId, {
      kind: "admin_payment_submitted",
      paymentId,
      ref: d.reference,
      amount,
      plan: plan?.name ?? "Plan",
      name: restaurant.name,
    }).catch(() => undefined)
  }

  revalidatePath("/dashboard/settings/billing")
  return { ok: true, message: "Payment submitted. We'll review it and get back to you." }
}
