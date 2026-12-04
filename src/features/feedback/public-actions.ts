"use server"

import { revalidateTag } from "next/cache"
import { after } from "next/server"
import { visitorSessionHash } from "@/features/engagement/record"
import { notifyNewFeedback } from "./notify"
import { parseSections } from "@/features/public-page/schemas"
import { restaurantTag } from "@/features/public-page/tags"
import { type ActionResult, zodFieldErrors } from "@/lib/action-result"
import { getEntitlement } from "@/lib/subscriptions/entitlement"
import { rateLimit } from "@/lib/security/rate-limit"
import { CAPTCHA_FAILED, verifyTurnstile } from "@/lib/security/turnstile"
import { getClientIp, hashIdentifier } from "@/lib/security/request"
import { alreadyCreated, idFor, isRepeatInsert } from "@/lib/idempotency"
import { createAdminClient } from "@/lib/supabase/admin"
import { submitFeedbackSchema } from "./schemas"

/**
 * Public, unauthenticated submission. Defences: Next.js Server Action origin check,
 * Zod validation, honeypot, per-visitor and per-IP rate limits, and a server-side
 * check that the restaurant is live with feedback enabled. Inserted with the service
 * role because guests have no table privileges.
 */
const SENT: ActionResult = { ok: true, message: "Thank you! Your feedback was sent privately to the restaurant." }

export async function submitFeedback(input: unknown): Promise<ActionResult> {
  const parsed = submitFeedbackSchema.safeParse(input)
  if (!parsed.success) {
    const honeypot = parsed.error.issues.some((i) => i.path[0] === "website")
    if (honeypot) return { ok: true } // pretend success to bots
    return { ok: false, error: "Please check the form.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  }
  const f = parsed.data

  // A double tap or a retry after a slow network: the first submit already saved it.
  // Checked before the rate limit and CAPTCHA (its token is single-use).
  const admin = createAdminClient()
  if (!admin) return { ok: false, error: "Feedback is unavailable right now." }
  if (await alreadyCreated(admin, "feedback", f.requestId)) return SENT

  const session = await visitorSessionHash()
  const ip = hashIdentifier(await getClientIp())
  const allowed =
    (await rateLimit(`feedback:${session}:${f.restaurantId}`, 5, 60 * 60)) && (await rateLimit(`feedback-ip:${ip}`, 30, 60 * 60))
  if (!allowed) return { ok: false, error: "You've sent several messages already. Please try again later." }

  const token = (input as { turnstileToken?: unknown } | null)?.turnstileToken
  if ((await verifyTurnstile(typeof token === "string" ? token : null, await getClientIp())) === "failed") {
    return { ok: false, error: CAPTCHA_FAILED }
  }

  const { data: restaurant } = await admin
    .from("restaurants")
    .select("id, section_visibility")
    .eq("id", f.restaurantId)
    .eq("status", "active")
    .eq("is_published", true)
    .maybeSingle()
  if (!restaurant || !parseSections(restaurant.section_visibility).feedback) {
    return { ok: false, error: "This restaurant isn't accepting feedback right now." }
  }
  // Expired subscription: reject without leaking anything (spec §2/§9).
  if ((await getEntitlement(restaurant.id)) !== "active") {
    return { ok: false, error: "This restaurant isn't accepting feedback right now." }
  }

  const { error } = await admin.from("feedback").insert({
    ...idFor(f.requestId),
    restaurant_id: f.restaurantId,
    overall_rating: f.overall,
    food_rating: f.food,
    service_rating: f.service,
    atmosphere_rating: f.atmosphere,
    message: f.message,
    contact_name: f.contactName,
    contact_email: f.contactEmail,
    contact_phone: f.contactPhone,
    session_hash: session,
  })
  if (error && isRepeatInsert(error, "feedback")) return SENT
  if (error) {
    console.error("[feedback] insert failed", error.code, error.message)
    return { ok: false, error: "We couldn't send your feedback. Please try again." }
  }
  // The public page shows the aggregate rating: refresh it in the background.
  revalidateTag(restaurantTag(f.restaurantId), "max")
  after(() => notifyNewFeedback(f.restaurantId, f.overall, f.message))
  return SENT
}
