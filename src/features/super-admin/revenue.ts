// Pure helpers for platform revenue stats (unit-tested; no server imports).

/** Start of the current calendar month and year in Pakistan time (UTC+5, no DST). */
export function revenuePeriodStarts(now: Date) {
  const PKT_MS = 5 * 3_600_000
  const local = new Date(now.getTime() + PKT_MS)
  const y = local.getUTCFullYear()
  const m = local.getUTCMonth()
  return {
    monthStart: new Date(Date.UTC(y, m, 1) - PKT_MS),
    yearStart: new Date(Date.UTC(y, 0, 1) - PKT_MS),
  }
}

/** Sums approved PKR payments (minor units) into whole rupees for this month and this year. */
export function sumRevenuePkr(
  rows: { amount_minor: number; currency: string; reviewed_at: string | null }[],
  monthStart: Date,
) {
  let month = 0
  let year = 0
  for (const r of rows) {
    if (r.currency !== "PKR") continue
    year += r.amount_minor
    if (r.reviewed_at && new Date(r.reviewed_at) >= monthStart) month += r.amount_minor
  }
  return { month: Math.round(month / 100), year: Math.round(year / 100) }
}
