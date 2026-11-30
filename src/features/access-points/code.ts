/** Unambiguous lowercase alphabet (no i, l, o, 0, 1). Must match the DB check. */
export const CODE_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"
export const CODE_LENGTH = 10
export const CODE_PATTERN = /^[a-hj-km-np-z2-9]{10}$/

export function isValidCode(code: string): boolean {
  return CODE_PATTERN.test(code)
}

/** ~49 bits of randomness from the platform CSPRNG, with rejection sampling (no bias). */
export function generateCode(): string {
  const out: string[] = []
  const limit = 256 - (256 % CODE_ALPHABET.length)
  while (out.length < CODE_LENGTH) {
    const bytes = new Uint8Array(16)
    crypto.getRandomValues(bytes)
    for (const b of bytes) {
      if (b < limit && out.length < CODE_LENGTH) out.push(CODE_ALPHABET[b % CODE_ALPHABET.length]!)
    }
  }
  return out.join("")
}
