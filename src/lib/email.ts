import "server-only"
import { isTestAddress, sendMail } from "@/lib/mailer"

export type EmailMessage = { to: string; subject: string; html: string; text: string }

/**
 * V1 entry point, kept for existing callers (invites, feedback alerts, billing). Sends through
 * the shared mailer (src/lib/mailer). Returns { sent: false } when email is not configured so
 * callers can fall back (e.g. show a shareable link) instead of pretending an email went out.
 */
export async function sendEmail(message: EmailMessage): Promise<{ sent: boolean }> {
  const result = await sendMail(message)
  return { sent: result.sent }
}

export { isTestAddress }
export { escapeHtml } from "./email-escape"
