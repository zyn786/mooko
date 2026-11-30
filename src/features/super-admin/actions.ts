"use server"

import { refresh } from "next/cache"
import { appUrl } from "@/config/env"
import { getSessionUser } from "@/features/auth/session"
import { invalidatePublicRestaurant } from "@/features/public-page/invalidate"
import { isPlatformAdmin } from "@/features/restaurants/queries"
import { ensureAccountForEmail } from "@/features/team/accounts"
import { inviteEmail } from "@/features/team/emails"
import { type ActionResult, zodFieldErrors } from "@/lib/action-result"
import { sendEmail } from "@/lib/email"
import { friendlyDbError } from "@/lib/errors"
import { createClient } from "@/lib/supabase/server"
import { createRestaurantSchema, setStatusSchema } from "./schemas"

async function requireAdminAal2() {
  const user = await getSessionUser()
  if (!user || user.aal !== "aal2" || !(await isPlatformAdmin(user.id))) return null
  return user
}

export type CreateRestaurantResult = ActionResult<{ restaurantId: string; emailed: boolean; loginUrl: string }>

export async function createRestaurant(input: unknown): Promise<CreateRestaurantResult> {
  const parsed = createRestaurantSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  }
  const admin = await requireAdminAal2()
  if (!admin) return { ok: false, error: "Admin verification required." }
  const { name, slug, categoryId, ownerEmail, ownerName } = parsed.data

  const supabase = await createClient()
  const { data: taken } = await supabase.from("restaurants").select("id").eq("slug", slug).maybeSingle()
  if (taken) return { ok: false, error: "That web address is already taken.", fieldErrors: { slug: "Already taken." } }

  const account = await ensureAccountForEmail(ownerEmail, ownerName)
  if ("error" in account) return { ok: false, error: account.error }

  const { data: restaurantId, error } = await supabase.rpc("admin_create_restaurant", {
    p_name: name,
    p_slug: slug,
    p_category: categoryId,
    p_owner: account.userId,
  })
  if (error || !restaurantId) {
    return {
      ok: false,
      error: friendlyDbError(error, "admin.create_restaurant"),
      fieldErrors: error?.code === "23505" ? { slug: "Already taken." } : undefined,
    }
  }

  const { sent } = await sendEmail(
    inviteEmail({ to: ownerEmail, restaurantName: name, role: "owner", invitedBy: null }),
  )
  refresh()
  return {
    ok: true,
    data: { restaurantId, emailed: sent, loginUrl: `${appUrl}/login` },
    message: sent ? `Created. Invitation emailed to ${ownerEmail}.` : "Created. Share the sign-in link with the owner.",
  }
}

export async function setRestaurantStatus(input: unknown): Promise<ActionResult> {
  const parsed = setStatusSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  const admin = await requireAdminAal2()
  if (!admin) return { ok: false, error: "Admin verification required." }

  const supabase = await createClient()
  const { error } = await supabase.rpc("admin_set_restaurant_status", {
    p_restaurant: parsed.data.restaurantId,
    p_status: parsed.data.status,
    p_reason: parsed.data.reason ?? null,
  })
  if (error) return { ok: false, error: friendlyDbError(error, "admin.status") }

  // Suspensions must take the public page offline immediately.
  const { data: restaurant } = await supabase
    .from("restaurants")
    .select("slug")
    .eq("id", parsed.data.restaurantId)
    .maybeSingle()
  invalidatePublicRestaurant(parsed.data.restaurantId, [restaurant?.slug])
  refresh()
  return { ok: true, message: "Status updated." }
}
