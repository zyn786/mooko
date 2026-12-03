import "server-only"
import { notFound } from "next/navigation"
import { getSessionUser, requireUser, type SessionUser } from "@/features/auth/session"
import { isPlatformAdmin } from "@/features/restaurants/queries"

export type AdminGate =
  | { kind: "ok"; user: SessionUser }
  /** Has the role but has not completed MFA in this session. */
  | { kind: "needs-mfa"; user: SessionUser }

/**
 * Super Admin gate. Non-admins get a 404 (the area's existence is not revealed).
 * Admins must reach AAL2 (TOTP) — the database enforces the same rule.
 */
export async function getAdminGate(): Promise<AdminGate> {
  const user = await requireUser("/super-admin")
  if (!(await isPlatformAdmin(user.id))) notFound()
  return user.aal === "aal2" ? { kind: "ok", user } : { kind: "needs-mfa", user }
}

/**
 * Session user with the super_admin role AND AAL2, or null. Used by privileged
 * server actions and API routes. (Lives here, not in the "use server" actions
 * module, so route handlers can import it.)
 */
export async function requireAdminAal2(): Promise<SessionUser | null> {
  const user = await getSessionUser()
  if (!user || user.aal !== "aal2" || !(await isPlatformAdmin(user.id))) return null
  return user
}
