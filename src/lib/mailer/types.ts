export type OutgoingEmail = {
  to: string
  subject: string
  html: string
  text: string
  replyTo?: string
  /**
   * Same key = same email: the provider sends it once even if the call is repeated (Resend keeps
   * keys 24 hours). Event handlers pass `<event id>:<template>` so a redelivered event can't
   * send twice.
   */
  idempotencyKey?: string
  /** Extra headers, e.g. List-Unsubscribe on marketing email. */
  headers?: Record<string, string>
}

export type SendResult =
  | { sent: true; providerId: string | null }
  | { sent: false; reason: "not_configured" | "test_address" | "unreachable" | "rejected" }

/** An email provider (Resend today). Swapping providers never touches templates or callers. */
export type EmailProvider = {
  readonly name: string
  send(email: OutgoingEmail & { from: string }): Promise<SendResult>
}

/** A rendered template: callers add `to` (and an idempotency key when they have one). */
export type RenderedEmail = { subject: string; html: string; text: string }
