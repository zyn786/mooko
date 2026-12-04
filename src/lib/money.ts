/** ISO 4217 minor-unit exponents for currencies Mooko supports. */
export const CURRENCY_EXPONENT: Record<string, number> = { PKR: 2, USD: 2, AED: 2, GBP: 2, EUR: 2, SAR: 2 }

export function currencyExponent(currency: string): number {
  return CURRENCY_EXPONENT[currency.toUpperCase()] ?? 2
}

/**
 * Parses a user-entered amount in major units ("1,250", "1250.5", "Rs 1,250.00")
 * into integer minor units using string arithmetic (no floating point).
 * Returns null for anything that isn't a non-negative amount with ≤ exponent decimals.
 */
export function parseMajorToMinor(input: string, exponent = 2): number | null {
  const cleaned = input
    .trim()
    .replace(/^(rs\.?|pkr)\s*/i, "")
    .replace(/,/g, "")
    .replace(/\s/g, "")
  if (!cleaned) return null
  const match = /^(\d{1,12})(?:\.(\d*))?$/.exec(cleaned)
  if (!match) return null
  const whole = match[1]!
  const fraction = match[2] ?? ""
  if (fraction.length > exponent) return null
  const minor = BigInt(whole) * 10n ** BigInt(exponent) + BigInt(fraction.padEnd(exponent, "0") || "0")
  if (minor > BigInt(Number.MAX_SAFE_INTEGER)) return null
  return Number(minor)
}

/** Integer minor units → plain major string for inputs: 125000 → "1250", 125050 → "1250.50". */
export function minorToMajorInput(minor: number, exponent = 2): string {
  const factor = 10 ** exponent
  const whole = Math.trunc(minor / factor)
  const fraction = minor % factor
  return fraction === 0 ? String(whole) : `${whole}.${String(fraction).padStart(exponent, "0")}`
}

/** 125000 PKR → "PKR 1,250"; 125050 → "PKR 1,250.50" (currency code, per the UI spec). */
export function formatMoney(minor: number, currency = "PKR"): string {
  const exponent = currencyExponent(currency)
  const factor = 10 ** exponent
  const hasFraction = minor % factor !== 0
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency,
    currencyDisplay: "code",
    minimumFractionDigits: hasFraction ? exponent : 0,
    maximumFractionDigits: exponent,
  })
    .format(minor / factor)
    .replace(/ /g, " ")
}
