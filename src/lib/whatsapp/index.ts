import "server-only"
import { optionalServerEnv } from "@/config/server-env"
import {
  inboundTextMessages,
  isValidMetaSignature,
  subscriptionChallenge,
  waMeLink,
  type InboundTextMessage,
} from "./meta"

export type { InboundTextMessage } from "./meta"

/**
 * Inbound WhatsApp provider. Mooko only receives messages (customer verification); it never
 * sends any, so there is no send method. Meta's Cloud API is the one implementation.
 */
export interface InboundWhatsAppProvider {
  /** Number guests message, E.164. */
  readonly businessNumber: string
  /** Link that opens WhatsApp with `text` ready to send to the business number. */
  chatLink(text: string): string
  /** Webhook setup handshake: the challenge to echo back, or null to refuse. */
  verifySubscription(params: URLSearchParams): string | null
  /** Checks the signature; null when it fails, else the text messages in the payload. */
  parseWebhook(rawBody: string, signature: string | null): InboundTextMessage[] | null
}

/** The configured provider, or null when the WhatsApp settings are missing. */
export function getWhatsAppProvider(): InboundWhatsAppProvider | null {
  const appSecret = optionalServerEnv("WHATSAPP_APP_SECRET")
  const verifyToken = optionalServerEnv("WHATSAPP_VERIFY_TOKEN")
  const phoneNumberId = optionalServerEnv("WHATSAPP_PHONE_NUMBER_ID")
  const businessNumber = optionalServerEnv("WHATSAPP_BUSINESS_NUMBER")
  if (!appSecret || !verifyToken || !phoneNumberId || !businessNumber) return null
  return {
    businessNumber,
    chatLink: (text) => waMeLink(businessNumber, text),
    verifySubscription: (params) => subscriptionChallenge(params, verifyToken),
    parseWebhook(rawBody, signature) {
      if (!isValidMetaSignature(rawBody, signature, appSecret)) return null
      try {
        return inboundTextMessages(JSON.parse(rawBody), phoneNumberId)
      } catch {
        return []
      }
    },
  }
}
