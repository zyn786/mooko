"use server"

import { refresh } from "next/cache"
import { requireUser } from "@/features/auth/session"
import { getMyRestaurants } from "@/features/restaurants/queries"
import { type ActionResult, zodFieldErrors } from "@/lib/action-result"
import { friendlyDbError } from "@/lib/errors"
import { createClient } from "@/lib/supabase/server"
import { generateCode } from "./code"
import { createAccessPointSchema, deleteAccessPointSchema, updateAccessPointSchema } from "./schemas"
import { alreadyCreated, idFor, isRepeatInsert } from "@/lib/idempotency"

const MAX_ACCESS_POINTS = 100

async function requireManagerOf(restaurantId: string) {
  const user = await requireUser()
  const membership = (await getMyRestaurants(user.id)).find((m) => m.restaurant.id === restaurantId)
  if (!membership || !["owner", "manager"].includes(membership.role)) return null
  return { user, membership }
}

export async function createAccessPoint(input: unknown): Promise<ActionResult> {
  const parsed = createAccessPointSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  }
  const { restaurantId, requestId, label, kind, destination } = parsed.data
  const access = await requireManagerOf(restaurantId)
  if (!access) return { ok: false, error: "You don't have permission to manage QR codes." }

  const supabase = await createClient()
  if (await alreadyCreated(supabase, "access_points", requestId)) {
    return { ok: true, message: kind === "nfc" ? "NFC tag link created." : "QR code created." }
  }
  const { count } = await supabase
    .from("access_points")
    .select("id", { count: "exact", head: true })
    .eq("restaurant_id", restaurantId)
  if ((count ?? 0) >= MAX_ACCESS_POINTS) {
    return { ok: false, error: `You can have up to ${MAX_ACCESS_POINTS} QR codes and NFC tags.` }
  }

  // Codes are random; retry on the (astronomically unlikely) unique collision.
  for (let attempt = 0; attempt < 3; attempt++) {
    const { error } = await supabase.from("access_points").insert({
      ...idFor(requestId),
      restaurant_id: restaurantId,
      code: generateCode(),
      label,
      kind,
      destination,
      created_by: access.user.id,
    })
    // A repeat of the same request (double tap) already created the code: report success once more.
    if (!error || isRepeatInsert(error, "access_points")) {
      refresh()
      return { ok: true, message: kind === "nfc" ? "NFC tag link created." : "QR code created." }
    }
    if (error.code !== "23505") return { ok: false, error: friendlyDbError(error, "access_point.create") }
  }
  return { ok: false, error: "Couldn't create a unique code. Try again." }
}

export async function updateAccessPoint(input: unknown): Promise<ActionResult> {
  const parsed = updateAccessPointSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  const { restaurantId, id, label, destination, isActive } = parsed.data
  const access = await requireManagerOf(restaurantId)
  if (!access) return { ok: false, error: "You don't have permission to manage QR codes." }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from("access_points")
    .update({ label, destination, is_active: isActive })
    .eq("id", id)
    .eq("restaurant_id", restaurantId)
    .select("id")
    .maybeSingle()
  if (error) return { ok: false, error: friendlyDbError(error, "access_point.update") }
  if (!data) return { ok: false, error: "Code not found." }
  refresh()
  return { ok: true, message: isActive ? "Saved." : "Deactivated. Scans now show “code not active”." }
}

export async function deleteAccessPoint(input: unknown): Promise<ActionResult> {
  const parsed = deleteAccessPointSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  const { restaurantId, id } = parsed.data
  const access = await requireManagerOf(restaurantId)
  if (!access) return { ok: false, error: "You don't have permission to manage QR codes." }

  const supabase = await createClient()
  // The RPC re-checks the role, locks the row, deletes and audits in one transaction.
  const { error } = await supabase.rpc("delete_access_point", { p_restaurant: restaurantId, p_id: id })
  if (error) {
    if (error.code === "P0002") return { ok: false, error: "That code was already removed." }
    return { ok: false, error: friendlyDbError(error, "access_point.delete") }
  }
  refresh()
  return { ok: true, message: "Code removed. Its past scans stay in analytics." }
}
