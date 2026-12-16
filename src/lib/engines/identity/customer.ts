import { createHash, randomInt } from "node:crypto"

/**
 * httpOnly cookie of a customer who opted in: a 32-byte random secret (base64url). The database
 * stores only its SHA-256 (`customer_devices.secret_hash`), as for counter devices.
 */
export const CUSTOMER_COOKIE = "mooko_customer"
const SECRET_RE = /^[A-Za-z0-9_-]{43}$/

export function parseCustomerCookie(value: string | undefined | null): string | null {
  return value && SECRET_RE.test(value) ? value : null
}

/** 31 letters and digits without look-alikes (no 0/O, 1/I/L), as on access-point codes. */
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
const CODE_LENGTH = 6
const CODE_TOKEN = new RegExp(`(?<![A-Z0-9])[${CODE_ALPHABET}]{${CODE_LENGTH}}(?![A-Z0-9])`, "g")
/** "CODE: AB3K9P" (the prefilled text, upper-cased): when present, the only candidate. */
const TAGGED_CODE = new RegExp(`CODE:?\\s*([${CODE_ALPHABET}]{${CODE_LENGTH}})(?![A-Z0-9])`)

export const VERIFICATION_PREFIX = "Mooko code:"

export function newVerificationCode(): string {
  let code = ""
  for (let i = 0; i < CODE_LENGTH; i++) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]
  return code
}

export function hashVerificationCode(code: string): string {
  return createHash("sha256").update(`verify:${code.toUpperCase()}`).digest("hex")
}

/** The text prefilled in WhatsApp. */
export function verificationMessage(code: string): string {
  return `${VERIFICATION_PREFIX} ${code}`
}

/**
 * Codes found in an inbound message (at most 3), so "Mooko code: ab3k9p" and a bare "AB3K9P" both
 * work. Lower case is accepted because some keyboards change the prefilled text.
 */
export function codesInMessage(text: string): string[] {
  const upper = text.toUpperCase()
  const tagged = TAGGED_CODE.exec(upper)
  if (tagged) return [tagged[1]]
  return [...new Set(upper.match(CODE_TOKEN) ?? [])].slice(0, 3)
}

export type CustomerStage = "anonymous" | "identified" | "verified" | "complete"

export const STAGE_ORDER: CustomerStage[] = ["anonymous", "identified", "verified", "complete"]

/** Shows a Pakistani number as "+92 300 1234567"; other numbers stay as stored. */
export function formatWhatsapp(e164: string): string {
  const pk = /^\+92(\d{3})(\d{7})$/.exec(e164)
  return pk ? `+92 ${pk[1]} ${pk[2]}` : e164
}
