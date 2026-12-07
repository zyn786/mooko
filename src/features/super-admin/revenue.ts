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

type RevenueRow = { amount_minor: number; currency: string; reviewed_at: string | null }

/**
 * Sums approved PKR payments (minor units) into whole rupees for this month and this year.
 * Rows before `yearStart` (when given) are ignored, so callers can pass a wider window.
 */
export function sumRevenuePkr(rows: RevenueRow[], monthStart: Date, yearStart?: Date) {
  let month = 0
  let year = 0
  for (const r of rows) {
    if (r.currency !== "PKR") continue
    const at = r.reviewed_at ? new Date(r.reviewed_at) : null
    if (yearStart && (!at || at < yearStart)) continue
    year += r.amount_minor
    if (at && at >= monthStart) month += r.amount_minor
  }
  return { month: Math.round(month / 100), year: Math.round(year / 100) }
}

const PKT_MS = 5 * 3_600_000
// Fixed labels: ICU versions disagree on short months ("Sep" vs "Sept").
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

/** Start (UTC instant) of the Pakistan-time calendar month `back` months before `now`'s month. */
export function pktMonthStart(now: Date, back = 0) {
  const local = new Date(now.getTime() + PKT_MS)
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth() - back, 1) - PKT_MS)
}

/** Approved PKR revenue per Pakistan calendar month, oldest first, ending with the current month. */
export function monthlyRevenuePkr(rows: RevenueRow[], now: Date, months = 6) {
  const buckets = Array.from({ length: months }, (_, i) => {
    const start = pktMonthStart(now, months - 1 - i)
    return { start, label: MONTHS[new Date(start.getTime() + PKT_MS).getUTCMonth()], minor: 0 }
  })
  for (const r of rows) {
    if (r.currency !== "PKR" || !r.reviewed_at) continue
    const at = new Date(r.reviewed_at).getTime()
    for (let i = buckets.length - 1; i >= 0; i--) {
      if (at >= buckets[i].start.getTime()) {
        buckets[i].minor += r.amount_minor
        break
      }
    }
  }
  return buckets.map((b) => ({ label: b.label, rupees: Math.round(b.minor / 100) }))
}

/** How many timestamps fall in each Pakistan calendar month, oldest first, ending with the current month. */
export function monthlyCounts(timestamps: string[], now: Date, months = 6) {
  const buckets = Array.from({ length: months }, (_, i) => {
    const start = pktMonthStart(now, months - 1 - i)
    return { start, label: MONTHS[new Date(start.getTime() + PKT_MS).getUTCMonth()], count: 0 }
  })
  for (const ts of timestamps) {
    const at = new Date(ts).getTime()
    for (let i = buckets.length - 1; i >= 0; i--) {
      if (at >= buckets[i].start.getTime()) {
        buckets[i].count += 1
        break
      }
    }
  }
  return buckets.map((b) => ({ label: b.label, count: b.count }))
}

/** Percent change, or null when there's no baseline to compare against. */
export function percentChange(current: number, previous: number) {
  if (previous <= 0) return null
  return Math.round(((current - previous) / previous) * 100)
}
