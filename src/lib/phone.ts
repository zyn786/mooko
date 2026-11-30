const E164 = /^\+[1-9]\d{7,14}$/

/**
 * Normalises phone input to E.164. Defaults to Pakistan (+92) for local formats:
 *   "0300 1234567" → "+923001234567", "92 300 1234567" → "+923001234567".
 * Returns null when the input cannot be a valid number.
 */
export function normalizePhone(input: string, defaultCountryCode = "92"): string | null {
  const trimmed = input.trim()
  if (!trimmed) return null
  let digits = trimmed.replace(/[\s\-().]/g, "")
  if (digits.startsWith("00")) digits = `+${digits.slice(2)}`
  if (!digits.startsWith("+")) {
    if (!/^\d+$/.test(digits)) return null
    if (digits.startsWith(defaultCountryCode) && digits.length >= 11) digits = `+${digits}`
    else if (digits.startsWith("0")) digits = `+${defaultCountryCode}${digits.slice(1)}`
    else digits = `+${defaultCountryCode}${digits}`
  }
  return E164.test(digits) ? digits : null
}

export function formatPhoneForDisplay(e164: string): string {
  // +923001234567 → +92 300 1234567 (Pakistan mobile); others unchanged.
  const pk = /^\+92(\d{3})(\d{7})$/.exec(e164)
  return pk ? `+92 ${pk[1]} ${pk[2]}` : e164
}
