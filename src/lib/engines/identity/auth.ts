/** Counter staff sign in as hidden Supabase users with this undeliverable address. */
export const HIDDEN_STAFF_DOMAIN = "staff.mooko.invalid"

export function hiddenStaffEmail(userId: string): string {
  return `pin-${userId}@${HIDDEN_STAFF_DOMAIN}`
}

export function isHiddenStaffEmail(email: string | null | undefined): boolean {
  return typeof email === "string" && email.trim().toLowerCase().endsWith(`@${HIDDEN_STAFF_DOMAIN}`)
}

/** Adding staff, setting PINs and registering devices need a sign-in this recent. */
export const RECENT_AUTH_SECONDS = 15 * 60

/**
 * Seconds since the newest sign-in recorded in the JWT `amr` claim, or null when there is none.
 * Refreshing a token keeps `amr`, so this measures the last real sign-in.
 */
export function authAgeSeconds(claims: { amr?: unknown } | null | undefined, nowSeconds: number): number | null {
  const amr = claims?.amr
  if (!Array.isArray(amr)) return null
  let newest: number | null = null
  for (const entry of amr) {
    const ts = (entry as { timestamp?: unknown } | null)?.timestamp
    if (typeof ts === "number" && Number.isFinite(ts) && (newest === null || ts > newest)) newest = ts
  }
  return newest === null ? null : Math.max(0, nowSeconds - newest)
}

export function isRecentAuth(
  claims: { amr?: unknown } | null | undefined,
  nowSeconds: number,
  maxAgeSeconds = RECENT_AUTH_SECONDS,
): boolean {
  const age = authAgeSeconds(claims, nowSeconds)
  return age !== null && age <= maxAgeSeconds
}
