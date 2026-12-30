import { createHmac, timingSafeEqual } from "node:crypto"

/**
 * Meta WhatsApp Cloud API, inbound only. Mooko never sends WhatsApp messages (no outbound cost):
 * it only reads the text a guest sends to Mooko's number. Pure functions, unit tested.
 */

export type InboundTextMessage = {
  /** Meta's message id (wamid…), unique per message: used for idempotency. */
  id: string
  /** Sender in E.164, e.g. +923001234567. Null when Meta hides it (guests with a WhatsApp username). */
  from: string | null
  /** Meta's business-scoped user id, e.g. PK.1349…; null in payloads without one. Never both null. */
  userId: string | null
  text: string
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a)
  const right = Buffer.from(b)
  return left.length === right.length && timingSafeEqual(left, right)
}

/** `X-Hub-Signature-256: sha256=<hex>`: HMAC-SHA256 of the raw request body with the app secret. */
export function isValidMetaSignature(rawBody: string, header: string | null, appSecret: string): boolean {
  if (!header || !header.startsWith("sha256=")) return false
  const expected = createHmac("sha256", appSecret).update(rawBody, "utf8").digest("hex")
  return safeEqual(header.slice(7).toLowerCase(), expected)
}

/** The GET handshake Meta sends when the webhook is set up. Returns the challenge to echo, or null. */
export function subscriptionChallenge(params: URLSearchParams, verifyToken: string): string | null {
  const challenge = params.get("hub.challenge")
  if (params.get("hub.mode") !== "subscribe" || !challenge || challenge.length > 200) return null
  return safeEqual(params.get("hub.verify_token") ?? "", verifyToken) ? challenge : null
}

/** Meta sends the sender as digits without "+". */
export function toE164(waId: unknown): string | null {
  if (typeof waId !== "string") return null
  const digits = waId.replace(/^\+/, "")
  return /^[1-9]\d{7,14}$/.test(digits) ? `+${digits}` : null
}

/** Business-scoped user id: country code, a dot, up to 128 letters or digits ("ENT." for parent ids). */
export function toWhatsAppUserId(value: unknown): string | null {
  return typeof value === "string" && /^[A-Z]{2}\.(ENT\.)?[A-Za-z0-9]{1,128}$/.test(value) ? value : null
}

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v)
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])

/**
 * Text messages sent to our phone number id. Status updates, media and messages to other numbers
 * of the same Meta app are ignored.
 */
export function inboundTextMessages(payload: unknown, phoneNumberId: string): InboundTextMessage[] {
  if (!isObj(payload) || payload.object !== "whatsapp_business_account") return []
  const out: InboundTextMessage[] = []
  for (const entry of list(payload.entry)) {
    if (!isObj(entry)) continue
    for (const change of list(entry.changes)) {
      if (!isObj(change) || change.field !== "messages" || !isObj(change.value)) continue
      const value = change.value
      if (!isObj(value.metadata) || value.metadata.phone_number_id !== phoneNumberId) continue
      for (const message of list(value.messages)) {
        if (!isObj(message) || message.type !== "text" || !isObj(message.text)) continue
        const from = toE164(message.from)
        const userId = toWhatsAppUserId(message.from_user_id)
        const id = typeof message.id === "string" && message.id.length <= 200 ? message.id : null
        const body = typeof message.text.body === "string" ? message.text.body.slice(0, 1000) : null
        if ((from || userId) && id && body) out.push({ id, from, userId, text: body })
      }
    }
  }
  return out
}

/** Click-to-chat link with the text prefilled. */
export function waMeLink(businessNumber: string, text: string): string {
  return `https://wa.me/${businessNumber.replace(/^\+/, "")}?text=${encodeURIComponent(text)}`
}
