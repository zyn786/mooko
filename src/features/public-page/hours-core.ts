// Zod-free opening-hours helpers. Client components (the guest page's open/closed badge)
// import this file so Zod stays out of the public bundle; the schema lives in ./hours.

export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const
export type DayKey = (typeof DAYS)[number]

export const DAY_LABELS: Record<DayKey, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
}

/**
 * Weekly schedule stored in restaurants.opening_hours.
 * Missing day = not set; empty array = closed; close < open = past midnight.
 */
export type OpeningHours = { [D in DayKey]?: [string, string][] }

export function hasAnyHours(hours: OpeningHours): boolean {
  return DAYS.some((d) => hours[d] !== undefined)
}

const toMinutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5))

/** Weekday + minutes-since-midnight for `now` in the given IANA time zone. */
export function localClock(now: Date, timeZone: string): { day: DayKey; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ""
  const day = get("weekday").toLowerCase().slice(0, 3) as DayKey
  return { day, minutes: Number(get("hour")) * 60 + Number(get("minute")) }
}

export type OpenState = { known: false } | { known: true; open: boolean }

export function openState(hours: OpeningHours, timeZone: string, now: Date): OpenState {
  const { day, minutes } = localClock(now, timeZone)
  const today = hours[day]
  const yesterday = hours[DAYS[(DAYS.indexOf(day) + 6) % 7]!]
  if (today === undefined && yesterday === undefined) return { known: false }

  const openToday = (today ?? []).some(([o, c]) => {
    const open = toMinutes(o)
    const close = toMinutes(c)
    return close > open ? minutes >= open && minutes < close : minutes >= open
  })
  const spillover = (yesterday ?? []).some(([o, c]) => toMinutes(c) < toMinutes(o) && minutes < toMinutes(c))
  return { known: true, open: openToday || spillover }
}

/** "09:00" → "9:00 AM" */
export function formatTime(hhmm: string): string {
  const h = Number(hhmm.slice(0, 2))
  const m = hhmm.slice(3, 5)
  const suffix = h < 12 ? "AM" : "PM"
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${h12}:${m} ${suffix}`
}

export function formatDay(intervals: [string, string][] | undefined): string {
  if (intervals === undefined) return "—"
  if (intervals.length === 0) return "Closed"
  return intervals.map(([o, c]) => `${formatTime(o)} – ${formatTime(c)}`).join(", ")
}
