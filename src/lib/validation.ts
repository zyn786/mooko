import { z } from "zod"
import { normalizePhone } from "./phone"

/** Empty string → null; otherwise trimmed text up to `max`. */
export const optionalText = (max: number, label = "This field") =>
  z
    .string()
    .trim()
    .max(max, `${label} must be ${max} characters or fewer.`)
    .transform((v) => (v.length === 0 ? null : v))

export const optionalHttpsUrl = (label = "Link") =>
  z
    .string()
    .trim()
    .max(2048, `${label} is too long.`)
    .transform((v) => (v.length === 0 ? null : v))
    .refine((v) => v === null || isHttpsUrl(v), `${label} must start with https://`)

/**
 * A review link points at a page, not just a site: it has a path or a query
 * ("https://g.page/r/abc/review" yes, "https://g.google.com" no).
 */
export function isReviewLink(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === "https:" && (url.pathname.replace(/\/+$/, "").length > 0 || url.search.length > 1)
  } catch {
    return false
  }
}

/** Optional Google review link: https and a link to the review page itself. */
export const optionalReviewUrl = (label = "Google review link") =>
  optionalHttpsUrl(label).refine(
    (v) => v === null || isReviewLink(v),
    `${label} must open your review page, e.g. https://g.page/r/…/review. Copy it from Google Business Profile → Ask for reviews.`,
  )

export const optionalPhone = z
  .string()
  .trim()
  .transform((v, ctx) => {
    if (v.length === 0) return null
    const phone = normalizePhone(v)
    if (!phone) {
      ctx.addIssue({ code: "custom", message: "Enter a valid phone number, e.g. 0300 1234567." })
      return z.NEVER
    }
    return phone
  })

export const optionalEmail = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .transform((v) => (v.length === 0 ? null : v))
  .refine((v) => v === null || z.email().safeParse(v).success, "Enter a valid email address.")

export function isHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === "https:" && Boolean(url.hostname) && !url.username && !url.password
  } catch {
    return false
  }
}
