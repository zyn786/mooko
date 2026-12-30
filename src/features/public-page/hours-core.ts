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

/** "21:00" → "9 PM", "21:30" → "9:30 PM" (for one-line status text). */
export function formatShortTime(hhmm: string): string {
  return formatTime(hhmm).replace(":00 ", " ")
}

/** `soon`: open, and closing within CLOSING_SOON_MINUTES. */
export type StatusLine = { known: false } | { known: true; open: boolean; soon: boolean; text: string }

export const CLOSING_SOON_MINUTES = 30

/**
 * One-line status for the guest page meta line: "Open until 11 PM", "Closes in 12 min", "Closed · Opens 6 PM",
 * "Closed · Opens tomorrow 9 AM", "Closed · Opens Monday 9 AM".
 */
export function statusLine(hours: OpeningHours, timeZone: string, now: Date): StatusLine {
  const state = openState(hours, timeZone, now)
  if (!state.known) return state
  const { day, minutes } = localClock(now, timeZone)
  const index = DAYS.indexOf(day)

  if (state.open) {
    const yesterday = hours[DAYS[(index + 6) % 7]!] ?? []
    const spill = yesterday.find(([o, c]) => toMinutes(c) < toMinutes(o) && minutes < toMinutes(c))
    const current =
      spill ??
      (hours[day] ?? []).find(([o, c]) => {
        const open = toMinutes(o)
        const close = toMinutes(c)
        return close > open ? minutes >= open && minutes < close : minutes >= open
      })
    if (!current) return { known: true, open: true, soon: false, text: "Open now" }
    const [opens, closes] = current
    const pastMidnight = toMinutes(closes) < toMinutes(opens) && minutes >= toMinutes(opens)
    const left = toMinutes(closes) + (pastMidnight ? 24 * 60 : 0) - minutes
    // Open around the clock is stored as days that end at midnight and start again: not closing.
    const carriesOn =
      (closes === "23:59" || closes === "00:00") &&
      (hours[DAYS[(index + 1) % 7]!] ?? []).some(([o]) => o === "00:00")
    const soon = left <= CLOSING_SOON_MINUTES && !carriesOn
    return { known: true, open: true, soon, text: soon ? `Closes in ${left} min` : `Open until ${formatShortTime(closes)}` }
  }

  for (let offset = 0; offset < 7; offset++) {
    const key = DAYS[(index + offset) % 7]!
    const next = (hours[key] ?? [])
      .map(([o]) => o)
      .filter((o) => offset > 0 || toMinutes(o) > minutes)
      .sort()[0]
    if (next) {
      const when = offset === 0 ? "" : offset === 1 ? "tomorrow " : `${DAY_LABELS[key]} `
      return { known: true, open: false, soon: false, text: `Closed · Opens ${when}${formatShortTime(next)}` }
    }
  }
  return { known: true, open: false, soon: false, text: "Closed now" }
}

export function formatDay(intervals: [string, string][] | undefined): string {
  if (intervals === undefined) return "—"
  if (intervals.length === 0) return "Closed"
  return intervals.map(([o, c]) => `${formatTime(o)} – ${formatTime(c)}`).join(", ")
}

/** "8 AM – 10 PM", for the guest page's week. */
export function formatDayShort(intervals: [string, string][] | undefined): string {
  if (intervals === undefined) return "—"
  if (intervals.length === 0) return "Closed"
  return intervals.map(([o, c]) => `${formatShortTime(o)} – ${formatShortTime(c)}`).join(", ")
}

export function greetingAt(now: Date, timeZone: string): string {
  const { minutes } = localClock(now, timeZone)
  if (minutes >= 5 * 60 && minutes < 12 * 60) return "Good morning"
  return minutes >= 12 * 60 && minutes < 17 * 60 ? "Good afternoon" : "Good evening"
}
