"use server"

import { refresh } from "next/cache"
import { requireUser } from "@/features/auth/session"
import { getMyRestaurants } from "@/features/restaurants/queries"
import type { ActionResult } from "@/lib/action-result"
import { friendlyDbError } from "@/lib/errors"
import { createClient } from "@/lib/supabase/server"
import { markAllReviewedSchema, setStatusSchema } from "./schemas"

const MESSAGES = { new: "Moved back to new.", reviewed: "Marked as reviewed.", archived: "Archived." } as const

export async function setFeedbackStatus(input: unknown): Promise<ActionResult> {
  const parsed = setStatusSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  const user = await requireUser()
  const membership = (await getMyRestaurants(user.id)).find((m) => m.restaurant.id === parsed.data.restaurantId)
  if (!membership || !["owner", "manager"].includes(membership.role)) {
    return { ok: false, error: "You don't have permission to manage feedback." }
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from("feedback")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.id)
    .eq("restaurant_id", parsed.data.restaurantId)
    .select("id")
    .maybeSingle()
  if (error) return { ok: false, error: friendlyDbError(error, "feedback.status") }
  if (!data) return { ok: false, error: "Feedback not found." }
  refresh()
  return { ok: true, message: MESSAGES[parsed.data.status] }
}

/** Inbox zero: every "new" message of one restaurant becomes "reviewed" (each row is stamped by trigger). */
export async function markAllFeedbackReviewed(input: unknown): Promise<ActionResult> {
  const parsed = markAllReviewedSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  const user = await requireUser()
  const membership = (await getMyRestaurants(user.id)).find((m) => m.restaurant.id === parsed.data.restaurantId)
  if (!membership || !["owner", "manager"].includes(membership.role)) {
    return { ok: false, error: "You don't have permission to manage feedback." }
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from("feedback")
    .update({ status: "reviewed" })
    .eq("restaurant_id", parsed.data.restaurantId)
    .eq("status", "new")
    .select("id")
  if (error) return { ok: false, error: friendlyDbError(error, "feedback.status") }
  refresh()
  const n = data?.length ?? 0
  return { ok: true, message: n ? `Marked ${n} as reviewed.` : "Nothing new to mark." }
}
