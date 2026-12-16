import "server-only"
import { optionalServerEnv } from "@/config/server-env"
import { resendProvider } from "./resend"
import type { EmailProvider, OutgoingEmail, SendResult } from "./types"

/**
 * Shared mailer (shared infrastructure, not an engine; docs/v2/M2-mailer.md). Every email the
 * app sends goes through `sendMail`. Supabase Auth's sign-in email is sent by Supabase over SMTP
 * (owner decision 2026-12-16) using a template built from the same layout.
 */

const DEFAULT_FROM = "Mooko <hello@mooko.app>"

/** The configured provider, or null when email is off (no RESEND_API_KEY). */
export function getEmailProvider(): EmailProvider | null {
  const key = optionalServerEnv("RESEND_API_KEY")
  return key ? resendProvider(key) : null
}

/**
 * Undeliverable addresses: fixture domains used by E2E and SQL tests, and the reserved `.invalid`
 * TLD (counter staff accounts are pin-<id>@staff.mooko.invalid and must never be emailed).
 */
export function isTestAddress(email: string): boolean {
  return /@(test\.mooko\.app|t\.mooko)$/i.test(email.trim()) || /\.invalid$/i.test(email.trim())
}

/**
 * Sends one email. Never throws. `{ sent: false }` means nothing went out, so callers can fall
 * back (show a link, retry later) instead of pretending it did.
 */
export async function sendMail(
  email: OutgoingEmail,
  provider: EmailProvider | null = getEmailProvider(),
): Promise<SendResult> {
  if (!provider) return { sent: false, reason: "not_configured" }
  // Test fixtures use undeliverable addresses; sending would only produce bounces that hurt the
  // sender reputation.
  if (isTestAddress(email.to)) return { sent: false, reason: "test_address" }
  const from = process.env.RESEND_FROM_EMAIL || DEFAULT_FROM
  return provider.send({ ...email, from })
}

export { renderEmail, type EmailBlock, type EmailContent } from "./layout"
export { broadcastEmail, staffLockedEmail, weekChange, weeklyDigestEmail, welcomeEmail, type DigestNumbers } from "./templates"
export type { EmailProvider, OutgoingEmail, RenderedEmail, SendResult } from "./types"
