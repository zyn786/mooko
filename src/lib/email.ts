import "server-only"
import { optionalServerEnv } from "@/config/server-env"

export type EmailMessage = { to: string; subject: string; html: string; text: string }

/**
 * Sends a transactional email through Resend's HTTP API.
 * Returns { sent: false } when Resend is not configured so callers can fall back
 * (e.g. show a shareable link) instead of pretending an email went out.
 */
export async function sendEmail(message: EmailMessage): Promise<{ sent: boolean }> {
  const apiKey = optionalServerEnv("RESEND_API_KEY")
  if (!apiKey) return { sent: false }
  // Test fixtures use undeliverable addresses; sending would only produce bounces that
  // hurt the sender reputation. Callers see { sent: false } exactly as if email were off.
  if (isTestAddress(message.to)) return { sent: false }
  const from = process.env.RESEND_FROM_EMAIL || "Mooko <hello@mooko.app>"

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [message.to], subject: message.subject, html: message.html, text: message.text }),
    // A slow mail provider must not hang the request that triggered the email.
    signal: AbortSignal.timeout(10_000),
  }).catch((error: unknown) => {
    console.error("[email] Resend unreachable", error instanceof Error ? error.message : error)
    return null
  })
  if (!response) return { sent: false }
  if (!response.ok) {
    console.error("[email] Resend error", response.status, await response.text().catch(() => ""))
    return { sent: false }
  }
  return { sent: true }
}

/** Reserved fixture domains used by E2E and SQL tests. */
export function isTestAddress(email: string): boolean {
  return /@(test\.mooko\.app|t\.mooko)$/i.test(email.trim())
}

export { escapeHtml } from "./email-escape"
