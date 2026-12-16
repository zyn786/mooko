import type { EmailProvider, OutgoingEmail, SendResult } from "./types"

/** Resend over its HTTP API. Never throws: failures come back as `{ sent: false }`. */
export function resendProvider(apiKey: string): EmailProvider {
  return {
    name: "resend",
    async send(email: OutgoingEmail & { from: string }): Promise<SendResult> {
      const headers: Record<string, string> = { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" }
      if (email.idempotencyKey) headers["Idempotency-Key"] = email.idempotencyKey
      const body: Record<string, unknown> = {
        from: email.from,
        to: [email.to],
        subject: email.subject,
        html: email.html,
        text: email.text,
      }
      if (email.replyTo) body.reply_to = email.replyTo
      if (email.headers && Object.keys(email.headers).length) body.headers = email.headers

      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        // A slow mail provider must not hang the request that triggered the email.
        signal: AbortSignal.timeout(10_000),
      }).catch((error: unknown) => {
        console.error("[email] Resend unreachable", error instanceof Error ? error.message : error)
        return null
      })
      if (!response) return { sent: false, reason: "unreachable" }
      if (!response.ok) {
        console.error("[email] Resend error", response.status, await response.text().catch(() => ""))
        return { sent: false, reason: "rejected" }
      }
      const json = (await response.json().catch(() => null)) as { id?: unknown } | null
      return { sent: true, providerId: typeof json?.id === "string" ? json.id : null }
    },
  }
}
