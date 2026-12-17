/** Multi-day presets (Super Admin offers these). */
export const PRESETS = [7, 30, 90] as const
/** The owner's Analytics presets: Today (1) plus the multi-day ones. */
export const RANGE_PRESETS = [1, ...PRESETS] as const
export type Preset = (typeof RANGE_PRESETS)[number]
export const presetLabel = (preset: Preset) => (preset === 1 ? "Today" : `${preset} days`)
export const MAX_SPAN_DAYS = 366

export type DateRange = {
  /** Inclusive local dates, YYYY-MM-DD. */
  from: string
  to: string
  days: number
  preset: Preset | null
  label: string
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

/** Today's date (YYYY-MM-DD) in the given IANA time zone. */
export function todayIn(timeZone: string, now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now)
}

function toUtc(date: string): number {
  return Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)))
}

export function addDays(date: string, n: number): string {
  return new Date(toUtc(date) + n * 86_400_000).toISOString().slice(0, 10)
}

export function daysBetween(from: string, to: string): number {
  return Math.round((toUtc(to) - toUtc(from)) / 86_400_000)
}

/** Every date from `from` to `to`, inclusive. */
export function eachDay(from: string, to: string): string[] {
  const out: string[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d)
  return out
}

function isRealDate(value: unknown): value is string {
  return typeof value === "string" && ISO_DATE.test(value) && new Date(`${value}T00:00:00Z`).toISOString().startsWith(value)
}

const shortDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })
export const formatDay = (date: string) => shortDate.format(new Date(`${date}T00:00:00Z`))
/** "3 Dec – 9 Dec", or "3 Dec" for a single day. */
const spanLabel = (from: string, to: string) => (from === to ? formatDay(from) : `${formatDay(from)} – ${formatDay(to)}`)

/** The same-length period right before `range` (for "vs previous period" comparisons). */
export function previousRange(range: DateRange): DateRange {
  const to = addDays(range.from, -1)
  const from = addDays(range.from, -range.days)
  const label = range.preset === 1 ? "yesterday" : spanLabel(from, to)
  return { from, to, days: range.days, preset: null, label }
}

/** Percent change from `before` to `now`, rounded; null when there's no baseline. */
export function percentChange(now: number, before: number): number | null {
  if (before <= 0) return null
  return Math.round(((now - before) / before) * 100)
}

/**
 * Resolves the analytics range from URL params. Presets end today (restaurant time; `range=1` is
 * today alone);
 * custom ranges are clamped to today and to MAX_SPAN_DAYS. Invalid input → 30 days.
 */
export function resolveRange(
  params: Record<string, string | string[] | undefined>,
  timeZone: string,
  now = new Date(),
): DateRange {
  const today = todayIn(timeZone, now)
  const from = params.from
  const to = params.to
  if (isRealDate(from) && isRealDate(to) && from <= to) {
    const end = to > today ? today : to
    const start = daysBetween(from, end) + 1 > MAX_SPAN_DAYS ? addDays(end, -(MAX_SPAN_DAYS - 1)) : from
    if (start <= end) {
      return {
        from: start,
        to: end,
        days: daysBetween(start, end) + 1,
        preset: null,
        label: spanLabel(start, end),
      }
    }
  }
  const raw = Number(typeof params.range === "string" ? params.range : 30)
  const preset: Preset = (RANGE_PRESETS as readonly number[]).includes(raw) ? (raw as Preset) : 30
  const label = preset === 1 ? "Today" : `Last ${preset} days`
  return { from: addDays(today, -(preset - 1)), to: today, days: preset, preset, label }
}

/**
 * Explains why the range shown differs from the custom dates asked for, or null when it doesn't
 * (resolveRange silently falls back or clamps, which reads as "the button did nothing").
 */
export function rangeNotice(params: Record<string, string | string[] | undefined>, range: DateRange): string | null {
  const { from, to } = params
  if (typeof from !== "string" && typeof to !== "string") return null
  if (range.preset !== null) {
    return `Those dates didn't work ("From" must be on or before "To"), so this shows the ${range.label.toLowerCase()}.`
  }
  if (range.from !== from || range.to !== to) {
    return `Showing ${range.label}: a range can't go past today or cover more than ${MAX_SPAN_DAYS} days.`
  }
  return null
}
