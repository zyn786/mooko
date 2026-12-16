import { createHmac } from "node:crypto"

export const PIN_RE = /^\d{4}$/

const BANNED = new Set(["2580", "1004", "6969"])

/**
 * Why a PIN is not allowed, or null when it is fine. 4 digits; refuses all-equal (0000),
 * straight runs up or down (0123, 4321, also wrapping 8901), pairs (1212, 1122), a few very
 * common PINs and the years 2000–2030.
 */
export function pinProblem(pin: string): string | null {
  if (!PIN_RE.test(pin)) return "Enter 4 digits."
  const d = [...pin].map(Number)
  if (d.every((x) => x === d[0])) return "Too easy to guess: all digits are the same."
  const steps = [d[1]! - d[0]!, d[2]! - d[1]!, d[3]! - d[2]!].map((s) => (s + 10) % 10)
  if (steps.every((s) => s === 1) || steps.every((s) => s === 9)) return "Too easy to guess: the digits are in a row."
  if (pin.slice(0, 2) === pin.slice(2)) return "Too easy to guess: the same pair twice."
  if (d[0] === d[1] && d[2] === d[3]) return "Too easy to guess: two doubled digits."
  if (BANNED.has(pin)) return "That PIN is one of the most common. Choose another."
  const year = Number(pin)
  if (year >= 2000 && year <= 2030) return "Don't use a year. Choose another."
  return null
}

/**
 * HMAC-SHA256(pepper, restaurant_id:pin), hex. The pepper lives only on the app server, so the
 * stored value is useless without it (a plain hash of 10,000 PINs is cracked instantly).
 * Including the restaurant keeps equal PINs in different restaurants unlinkable.
 */
export function pinHmac(restaurantId: string, pin: string, pepper: string): string {
  return createHmac("sha256", pepper).update(`${restaurantId}:${pin}`).digest("hex")
}
