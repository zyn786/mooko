"use server"

import { SUPPORT_EMAIL } from "@/config/site"

import { emailSchema } from "@/features/auth/schemas"
import { zodFieldErrors } from "@/lib/action-result"
import { normalizePhone } from "@/lib/phone"
import { rateLimit } from "@/lib/security/rate-limit"
import { getClientIp, hashIdentifier } from "@/lib/security/request"
import { HONEYPOT_FIELD } from "@/components/honeypot"
import { CAPTCHA_FAILED, verifyTurnstile } from "@/lib/security/turnstile"
import { createAdminClient } from "@/lib/supabase/admin"
import { z } from "zod"

const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(120, "Name is too long."),
  email: emailSchema,
  phone: z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (!v) return null
      const e164 = normalizePhone(v)
      if (!e164) {
        ctx.addIssue({ code: "custom", message: "Enter a valid phone number, e.g. 0300 1234567." })
        return z.NEVER
      }
      return e164
    }),
  restaurantName: z
    .string()
    .trim()
    .max(120, "Too long.")
    .transform((v) => v || null),
  city: z
    .string()
    .trim()
    .max(80, "Too long.")
    .transform((v) => v || null),
  message: z.string().trim().min(10, "Tell us a little more (at least 10 characters).").max(2000, "Message is too long."),
})

export type ContactState = {
  status: "idle" | "sent" | "error"
  error?: string
  fieldErrors?: Record<string, string>
  values?: Record<string, string>
}

const read = (fd: FormData, k: string) => String(fd.get(k) ?? "")

/** Stores a contact request for the Super Admin inbox (service role, after checks). */
export async function sendContactRequest(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const values = {
    name: read(formData, "name"),
    email: read(formData, "email"),
    phone: read(formData, "phone"),
    restaurantName: read(formData, "restaurantName"),
    city: read(formData, "city"),
    message: read(formData, "message"),
  }
  // Honeypot: bots see the normal success screen; nothing is stored.
  if (read(formData, HONEYPOT_FIELD)) return { status: "sent" }

  const parsed = contactSchema.safeParse(values)
  if (!parsed.success) {
    return { status: "error", error: "Check the highlighted fields.", fieldErrors: zodFieldErrors(parsed.error.issues), values }
  }

  const ip = hashIdentifier(await getClientIp())
  const allowed =
    (await rateLimit(`contact:ip:${ip}`, 5, 60 * 60)) &&
    (await rateLimit(`contact:email:${hashIdentifier(parsed.data.email)}`, 3, 60 * 60))
  if (!allowed) return { status: "error", error: "You've sent a few messages already. Please try again later.", values }

  if ((await verifyTurnstile(read(formData, "cf-turnstile-response"), await getClientIp())) === "failed") {
    return { status: "error", error: CAPTCHA_FAILED, values }
  }

  const admin = createAdminClient()
  if (!admin) return { status: "error", error: `Messages can't be sent right now. Email ${SUPPORT_EMAIL} instead.`, values }
  const d = parsed.data
  const { error } = await admin.from("contact_requests").insert({
    name: d.name,
    email: d.email,
    phone: d.phone,
    restaurant_name: d.restaurantName,
    city: d.city,
    message: d.message,
  })
  if (error) {
    console.error("[contact] insert failed", error.code, error.message)
    return { status: "error", error: "We couldn't send your message. Please try again.", values }
  }
  return { status: "sent" }
}
