/**
 * Format of the short-lived loyalty card code (client-safe: used by the counter scanner and the
 * loyalty engine). 6 characters from 31 letters and digits without look-alikes (no 0/O, 1/I/L).
 */
export const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
export const CODE_LENGTH = 6
const CODE_RE = new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`)

/** What the card's QR holds: a prefix (so other QR codes are ignored) and the code. */
export const QR_PREFIX = "MOOKO-CARD:"

export function qrPayload(code: string): string {
  return `${QR_PREFIX}${code}`
}

/** A scanned QR or a typed code → the code, or null. Spaces, dashes and case are forgiven when typed. */
export function parseCounterCode(input: string): string | null {
  const raw = input.trim().toUpperCase()
  const body = raw.startsWith(QR_PREFIX) ? raw.slice(QR_PREFIX.length) : raw.replace(/[\s-]/g, "")
  return CODE_RE.test(body) ? body : null
}
