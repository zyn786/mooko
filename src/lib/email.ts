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
  const from = process.env.RESEND_FROM_EMAIL || "Mooko <hello@mooko.app>"

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [message.to], subject: message.subject, html: message.html, text: message.text }),
  })
  if (!response.ok) {
    console.error("[email] Resend error", response.status, await response.text().catch(() => ""))
    return { sent: false }
  }
  return { sent: true }
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}
