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
import { sniffFileType } from "@/lib/file-sniff"
import { createAdminClient } from "@/lib/supabase/admin"
import { submitFeedbackSchema } from "./schemas"

/**
 * Public, unauthenticated submission. Defences: Next.js Server Action origin check,
 * Zod validation, honeypot, per-visitor and per-IP rate limits, and a server-side
 * check that the restaurant is live with feedback enabled. Inserted with the service
 * role because guests have no table privileges.
 */
const SENT: ActionResult = { ok: true, message: "Thank you! Your feedback was sent privately to the restaurant." }

const PHOTO_BUCKET = "feedback-photos"
/** Client shrinks to ~1280 px JPEG; the Server Action body limit is 1 MB anyway. */
const PHOTO_MAX_BYTES = 1024 * 1024
const PHOTO_EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }

/** null = no photo; "invalid" = something was sent but it isn't a small JPG/PNG/WebP. */
async function readPhoto(value: unknown): Promise<{ bytes: Uint8Array; type: string; ext: string } | null | "invalid"> {
  if (value === undefined || value === null || value === "") return null
  if (!(value instanceof Blob) || value.size === 0 || value.size > PHOTO_MAX_BYTES) return "invalid"
  const bytes = new Uint8Array(await value.arrayBuffer())
  // Trust the bytes, not the browser-reported type.
  const type = sniffFileType(bytes.subarray(0, 16))
  const ext = type ? PHOTO_EXT[type] : undefined
  return type && ext ? { bytes, type, ext } : "invalid"
}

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
  // Guests on a restaurant's Wi-Fi (and many on Pakistani mobile carriers) share one public IP:
  // the IP cap is per restaurant, with a looser cap across restaurants against floods.
  const allowed =
    (await rateLimit(`feedback:${session}:${f.restaurantId}`, 5, 60 * 60)) &&
    (await rateLimit(`feedback-ip:${ip}:${f.restaurantId}`, 30, 60 * 60)) &&
    (await rateLimit(`feedback-ip:${ip}`, 100, 60 * 60))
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

  const id = f.requestId ?? crypto.randomUUID()
  const photo = await readPhoto((input as { photo?: unknown } | null)?.photo)
  if (photo === "invalid") {
    return {
      ok: false,
      error: "That photo couldn't be used. Try a JPG or PNG.",
      fieldErrors: { photo: "Use a JPG, PNG or WebP photo." },
    }
  }
  let photoPath: string | null = null
  if (photo) {
    photoPath = `${f.restaurantId}/${id}.${photo.ext}`
    const { error: uploadError } = await admin.storage
      .from(PHOTO_BUCKET)
      .upload(photoPath, photo.bytes, { contentType: photo.type, upsert: false })
    if (uploadError) {
      console.error("[feedback] photo upload failed", uploadError.message)
      return { ok: false, error: "We couldn't upload your photo. Remove it or try again." }
    }
  }

  const { error } = await admin.from("feedback").insert({
    ...idFor(id),
    restaurant_id: f.restaurantId,
    overall_rating: f.overall,
    food_rating: f.food,
    service_rating: f.service,
    atmosphere_rating: f.atmosphere,
    highlights: f.highlights,
    message: f.message,
    contact_name: f.contactName,
    contact_email: f.contactEmail,
    contact_phone: f.contactPhone,
    photo_path: photoPath,
    session_hash: session,
  })
  if (error && photoPath) await admin.storage.from(PHOTO_BUCKET).remove([photoPath])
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
