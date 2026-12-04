"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { appUrl } from "@/config/env"
import { requireUser } from "@/features/auth/session"
import { writePendingLogin } from "@/features/auth/pending"
import { ACTIVE_RESTAURANT_COOKIE } from "@/features/restaurants/context"
import { ensureAccountForEmail } from "@/features/team/accounts"
import { zodFieldErrors } from "@/lib/action-result"
import { friendlyDbError } from "@/lib/errors"
import { rateLimit } from "@/lib/security/rate-limit"
import { getClientIp, hashIdentifier } from "@/lib/security/request"
import { HONEYPOT_FIELD } from "@/components/honeypot"
import { CAPTCHA_FAILED, verifyTurnstile } from "@/lib/security/turnstile"
import { createClient } from "@/lib/supabase/server"
import { registerSchema, restaurantSignupSchema } from "./schemas"

export type RegisterState = {
  error: string | null
  fieldErrors?: Record<string, string>
  /** Echoed back so a failed attempt never wipes what the person typed. */
  values?: Record<string, string>
}

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "")

/**
 * Step 1: create (or reuse) an account for this email and send a sign-in code.
 * The response is identical whether or not the email already has an account, and the
 * account grants nothing until a restaurant membership exists.
 */
export async function startRegistration(_prev: RegisterState, formData: FormData): Promise<RegisterState> {
  const values = { fullName: text(formData, "fullName"), email: text(formData, "email") }
  // Honeypot first: a bot gets exactly the normal "check your email" flow, but no
  // account is created and nothing is sent.
  if (text(formData, HONEYPOT_FIELD)) {
    await writePendingLogin({ email: values.email.slice(0, 254), next: "/onboarding" })
    redirect("/auth/verify")
  }
  const parsed = registerSchema.safeParse({
    fullName: values.fullName,
    email: values.email,
    terms: formData.get("terms") ?? undefined,
  })
  if (!parsed.success) {
    return { error: "Check the highlighted fields.", fieldErrors: zodFieldErrors(parsed.error.issues), values }
  }
  const { email, fullName } = parsed.data

  const ip = hashIdentifier(await getClientIp())
  const allowed =
    (await rateLimit(`register:ip:${ip}`, 5, 60 * 60)) && (await rateLimit(`otp:email:${hashIdentifier(email)}`, 5, 15 * 60))
  if (!allowed) return { error: "Too many attempts. Please wait a few minutes and try again.", values }

  if ((await verifyTurnstile(text(formData, "cf-turnstile-response"), await getClientIp())) === "failed") {
    return { error: CAPTCHA_FAILED, values }
  }

  const account = await ensureAccountForEmail(email, fullName)
  if ("error" in account) return { error: "We couldn't start your registration right now. Please try again.", values }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: false,
      emailRedirectTo: `${appUrl}/auth/callback?next=${encodeURIComponent("/onboarding")}`,
    },
  })
  if (error) {
    if (error.status === 429) return { error: "Too many emails sent. Please wait a minute and try again.", values }
    console.error("[register] signInWithOtp failed", error.code, error.message)
    return { error: "We couldn't send the code right now. Please try again.", values }
  }

  await writePendingLogin({ email, next: "/onboarding" })
  redirect("/auth/verify")
}

const REGISTER_ERRORS: Record<string, string> = {
  pending_exists: "You already have a restaurant waiting for approval. We'll be in touch soon.",
  limit_reached: "You've registered the maximum number of restaurants. Contact Mooko to add more.",
}

/** Step 2: the signed-in person registers their restaurant (starts pending). */
export async function registerRestaurant(_prev: RegisterState, formData: FormData): Promise<RegisterState> {
  const user = await requireUser("/onboarding")
  const values = {
    name: text(formData, "name"),
    slug: text(formData, "slug"),
    categoryId: text(formData, "categoryId"),
    city: text(formData, "city"),
    phone: text(formData, "phone"),
    address: text(formData, "address"),
  }
  const parsed = restaurantSignupSchema.safeParse(values)
  if (!parsed.success) {
    return { error: "Check the highlighted fields.", fieldErrors: zodFieldErrors(parsed.error.issues), values }
  }
  if (!(await rateLimit(`register-restaurant:${user.id}`, 10, 60 * 60))) {
    return { error: "Too many attempts. Please try again later.", values }
  }

  const d = parsed.data
  const supabase = await createClient()
  const { data: id, error } = await supabase.rpc("register_restaurant", {
    p_name: d.name,
    p_slug: d.slug,
    p_category: d.categoryId ?? undefined,
    p_city: d.city,
    p_phone: d.phone,
    p_address: d.address,
  })
  if (error) {
    if (error.code === "23505") {
      return { error: "That web address is taken.", fieldErrors: { slug: "That web address is taken. Try another." }, values }
    }
    const known = Object.keys(REGISTER_ERRORS).find((k) => error.message === k)
    return { error: known ? REGISTER_ERRORS[known]! : friendlyDbError(error, "register"), values }
  }

  ;(await cookies()).set(ACTIVE_RESTAURANT_COOKIE, String(id), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  })
  redirect("/dashboard?welcome=1")
}
