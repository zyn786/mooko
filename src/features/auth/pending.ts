import "server-only"
import { cookies } from "next/headers"
import { safeNextPath } from "@/lib/navigation"

/** Short-lived httpOnly cookie holding the email a login code was sent to. */
export const PENDING_COOKIE = "mooko_pending_login"
export const PENDING_MAX_AGE = 60 * 10

export type PendingLogin = { email: string; next: string }

export async function readPendingLogin(): Promise<PendingLogin | null> {
  const raw = (await cookies()).get(PENDING_COOKIE)?.value
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Partial<PendingLogin>
    if (typeof parsed.email !== "string") return null
    return { email: parsed.email, next: safeNextPath(parsed.next) }
  } catch {
    return null
  }
}

export async function writePendingLogin(value: PendingLogin) {
  ;(await cookies()).set(PENDING_COOKIE, JSON.stringify(value), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: PENDING_MAX_AGE,
  })
}

export async function clearPendingLogin() {
  ;(await cookies()).delete(PENDING_COOKIE)
}
