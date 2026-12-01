"use server"

import { redirect } from "next/navigation"
import { appUrl } from "@/config/env"
import { safeNextPath } from "@/lib/navigation"
import { rateLimit } from "@/lib/security/rate-limit"
import { getClientIp, hashIdentifier } from "@/lib/security/request"
import { createClient } from "@/lib/supabase/server"
import { activatePendingInvites } from "./invites"
import { clearPendingLogin, readPendingLogin, writePendingLogin } from "./pending"
import { requestCodeSchema, verifyCodeSchema } from "./schemas"

export type FormState = { error: string | null }

/** Step 1: email a one-time code. Never reveals whether the account exists. */
export async function requestLoginCode(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = requestCodeSchema.safeParse({
    email: formData.get("email"),
    next: formData.get("next") ?? undefined,
  })
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Enter a valid email address." }
  }
  const { email } = parsed.data
  const next = safeNextPath(parsed.data.next)

  const ip = hashIdentifier(await getClientIp())
  const allowed =
    (await rateLimit(`otp:ip:${ip}`, 10, 15 * 60)) &&
    (await rateLimit(`otp:email:${hashIdentifier(email)}`, 5, 15 * 60))
  if (!allowed) {
    return { error: "Too many attempts. Please wait a few minutes and try again." }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      // Sign-in never creates accounts: they come from invitations or /register.
      shouldCreateUser: false,
      emailRedirectTo: `${appUrl}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  })

  // No such user → Supabase refuses because signups are off for OTP. Treat as
  // success so the response does not reveal which emails have accounts.
  const silentCodes = new Set(["otp_disabled", "signup_disabled", "user_not_found"])
  if (error && !silentCodes.has(error.code ?? "")) {
    if (error.status === 429) {
      return { error: "Too many emails sent. Please wait a minute and try again." }
    }
    console.error("[auth] signInWithOtp failed", error.code, error.message)
    return { error: "We couldn't send the code right now. Please try again." }
  }

  await writePendingLogin({ email, next })
  redirect("/auth/verify")
}

/** Step 2: verify the emailed code and start the session. */
export async function verifyLoginCode(_prev: FormState, formData: FormData): Promise<FormState> {
  const pending = await readPendingLogin()
  if (!pending) {
    return { error: "Your sign-in request expired. Please request a new code." }
  }

  const parsed = verifyCodeSchema.safeParse({ code: formData.get("code") })
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Enter the code from your email." }
  }

  const allowed = await rateLimit(`otp-verify:${hashIdentifier(pending.email)}`, 10, 15 * 60)
  if (!allowed) {
    return { error: "Too many attempts. Please request a new code in a few minutes." }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.verifyOtp({
    email: pending.email,
    token: parsed.data.code,
    type: "email",
  })
  if (error) {
    return { error: "That code is invalid or has expired." }
  }

  await activatePendingInvites(supabase)
  await clearPendingLogin()
  redirect(pending.next)
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect("/login")
}
