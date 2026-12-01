"use server"

import { refresh } from "next/cache"
import { appUrl } from "@/config/env"
import { requireUser } from "@/features/auth/session"
import { type ActionResult, zodFieldErrors } from "@/lib/action-result"
import { sendEmail } from "@/lib/email"
import { friendlyDbError } from "@/lib/errors"
import { rateLimit } from "@/lib/security/rate-limit"
import { createClient } from "@/lib/supabase/server"
import { ensureAccountForEmail } from "./accounts"
import { inviteEmail } from "./emails"
import { changeRoleSchema, inviteMemberSchema, setMemberActiveSchema, setMemberBranchesSchema } from "./schemas"

export type InviteResult = ActionResult<{ emailed: boolean; loginUrl: string }>

export async function inviteMember(input: unknown): Promise<InviteResult> {
  const parsed = inviteMemberSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  }
  const { restaurantId, email, fullName, role } = parsed.data
  const user = await requireUser()
  const supabase = await createClient()

  // Authorise BEFORE touching the service-role client. The RPC re-checks anyway.
  const { data: allowed, error: checkError } = await supabase.rpc("can_manage_team", {
    p_restaurant: restaurantId,
    p_role: role,
  })
  if (checkError) return { ok: false, error: friendlyDbError(checkError, "team.check") }
  if (!allowed) return { ok: false, error: "You don't have permission to invite this role." }

  if (!(await rateLimit(`invite:${user.id}`, 20, 60 * 60))) {
    return { ok: false, error: "Too many invitations. Try again later." }
  }

  const account = await ensureAccountForEmail(email, fullName)
  if ("error" in account) return { ok: false, error: account.error }

  const { error } = await supabase.rpc("add_member", {
    p_restaurant: restaurantId,
    p_user: account.userId,
    p_role: role,
  })
  if (error) {
    return { ok: false, error: friendlyDbError(error, "team.invite"), fieldErrors: undefined }
  }

  const [{ data: restaurant }, { data: me }] = await Promise.all([
    supabase.from("restaurants").select("name").eq("id", restaurantId).maybeSingle(),
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
  ])
  const { sent } = await sendEmail(
    inviteEmail({
      to: email,
      restaurantName: restaurant?.name ?? "your restaurant",
      role,
      invitedBy: me?.full_name ?? null,
    }),
  )

  refresh()
  return {
    ok: true,
    data: { emailed: sent, loginUrl: `${appUrl}/login` },
    message: sent ? `Invitation emailed to ${email}.` : `${email} was added. Share the sign-in link with them.`,
  }
}

export async function changeMemberRole(input: unknown): Promise<ActionResult> {
  const parsed = changeRoleSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  await requireUser()
  const supabase = await createClient()
  const { error } = await supabase.rpc("update_member_role", {
    p_member: parsed.data.memberId,
    p_role: parsed.data.role,
  })
  if (error) return { ok: false, error: friendlyDbError(error, "team.role") }
  refresh()
  return { ok: true, message: "Role updated." }
}

export async function setMemberActive(input: unknown): Promise<ActionResult> {
  const parsed = setMemberActiveSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  await requireUser()
  const supabase = await createClient()
  const { error } = await supabase.rpc("set_member_active", {
    p_member: parsed.data.memberId,
    p_active: parsed.data.active,
  })
  if (error) return { ok: false, error: friendlyDbError(error, "team.active") }
  refresh()
  return { ok: true, message: parsed.data.active ? "Access restored." : "Access removed." }
}

/** Which branches a staff member covers (empty = all). The RPC re-checks the caller. */
export async function setMemberBranches(input: unknown): Promise<ActionResult> {
  const parsed = setMemberBranchesSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  await requireUser()
  const supabase = await createClient()
  const { error } = await supabase.rpc("set_member_branches", {
    p_member: parsed.data.memberId,
    p_branches: [...new Set(parsed.data.branchIds)],
  })
  if (error) return { ok: false, error: friendlyDbError(error, "team.branches") }
  refresh()
  return { ok: true, message: "Branches updated." }
}
