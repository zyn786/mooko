"use server"

import { revalidatePath } from "next/cache"
import { type ActionResult, zodFieldErrors } from "@/lib/action-result"
import { friendlyDbError } from "@/lib/errors"
import { parseMajorToMinor } from "@/lib/money"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { createClient } from "@/lib/supabase/server"
import { formatMoney } from "@/lib/money"
import { notifyRestaurantOwner } from "./notify"
import { paymentSchema } from "./schemas"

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
  })
  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "This transaction reference was already submitted." }
    }
    return { ok: false, error: friendlyDbError(error, "billing") }
  }

  // Confirmation email to the owner (spec §10); deduped by payment id.
  const { data: restaurant } = await supabase
    .from("restaurants")
    .select("name")
    .eq("id", d.restaurantId)
    .maybeSingle()
  const paymentId = id
  if (paymentId && restaurant) {
    notifyRestaurantOwner(
      d.restaurantId,
      { kind: "payment_submitted", ref: d.reference, amount: formatMoney(minor, d.currency), name: restaurant.name },
      paymentId,
    ).catch(() => undefined)
  }

  revalidatePath("/dashboard/settings/billing")
  return { ok: true, message: "Payment submitted. We'll review it and get back to you." }
}
