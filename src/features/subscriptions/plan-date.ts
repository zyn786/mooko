const shortDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Karachi" })
/** Accounts without an end are stored as paid about 100 years ahead. */
const NO_EXPIRY_MS = 50 * 365 * 86_400_000

/** What Home says after the plan's name: "ends 20 Dec", "renews 12 Jan", "was due 28 Dec", "no expiry", or nothing. */
export function planDateLabel(
  s: { status: string; trialEndsAt: string | null; currentPeriodEnd: string | null } | null,
  now: number,
): string | null {
  if (s?.status === "trialing" && s.trialEndsAt) return `ends ${shortDate.format(new Date(s.trialEndsAt))}`
  if ((s?.status !== "active" && s?.status !== "past_due") || !s.currentPeriodEnd) return null
  const end = new Date(s.currentPeriodEnd)
  if (end.getTime() - now > NO_EXPIRY_MS) return "no expiry"
  return `${end.getTime() <= now ? "was due" : "renews"} ${shortDate.format(end)}`
}
