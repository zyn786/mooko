"use client"

import { useSyncExternalStore } from "react"
import { cn } from "cn"
import {
  DAYS,
  DAY_LABELS,
  formatDay,
  formatDayShort,
  greetingAt,
  localClock,
  openState,
  statusLine,
  type DayKey,
  type OpeningHours,
} from "../hours-core"

const subscribe = (onChange: () => void) => {
  const id = setInterval(onChange, 30_000)
  return () => clearInterval(id)
}
// Minute resolution keeps the snapshot stable between renders.
const getSnapshot = () => Math.floor(Date.now() / 60_000)
const getServerSnapshot = () => null

/**
 * Current time on the client only (null during SSR/hydration): the page HTML is
 * cached, the current time is not.
 */
function useNow(): Date | null {
  const minute = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  return minute === null ? null : new Date(minute * 60_000)
}

type Props = { hours: OpeningHours; timeZone: string }

/**
 * White badge on the cover: "● Open until 10 PM" (green), "● Closes in 12 min" (amber) or
 * "● Closed · Opens 9 AM" (red). Nothing until the time is known or when no hours are set. It sits in
 * an absolutely placed row, so appearing moves nothing. Not a live region: a screen reader would read
 * the countdown out every minute.
 */
export function OpenBadge({ hours, timeZone }: Props) {
  const now = useNow()
  if (!now) return null
  const status = statusLine(hours, timeZone, now)
  if (!status.known) return null
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[0.75rem] leading-4 font-medium text-foreground tabular-nums">
      <span
        aria-hidden
        className={cn("size-2 shrink-0 rounded-full", status.soon ? "bg-warning" : status.open ? "bg-success" : "bg-destructive")}
      />
      <span className="truncate">{status.text}</span>
    </span>
  )
}

/** "Good evening" at the café, whatever the phone is set to. Keeps its line before the time is known. */
export function Greeting({ timeZone }: { timeZone: string }) {
  const now = useNow()
  return <p className="min-h-[1.125rem] text-[0.8125rem] leading-[1.125rem] font-medium text-brand-lime">{now ? greetingAt(now, timeZone) : null}</p>
}

/** "Open now" / "Closed now". */
export function OpenNow({ hours, timeZone }: Props) {
  const now = useNow()
  const state = now ? openState(hours, timeZone, now) : null
  return state?.known ? <>{state.open ? "Open now" : "Closed now"}</> : null
}

/** The guest page's week, today marked. */
export function WeekHours({ hours, timeZone }: Props) {
  const now = useNow()
  const today: DayKey | null = now ? localClock(now, timeZone).day : null
  return (
    <ul>
      {DAYS.map((day) => (
        <li
          key={day}
          aria-current={day === today ? "date" : undefined}
          className={cn("flex justify-between gap-3 rounded-xl px-3 py-1.5 text-[0.9375rem] leading-[1.375rem]", day === today && "bg-muted font-semibold")}
        >
          <span>{DAY_LABELS[day]}</span>
          <span className="text-right tabular-nums">{formatDayShort(hours[day])}</span>
        </li>
      ))}
    </ul>
  )
}

export function HoursList({ hours, timeZone }: Props) {
  const now = useNow()
  const today: DayKey | null = now ? localClock(now, timeZone).day : null
  return (
    <dl className="divide-y">
      {DAYS.map((day) => (
        <div key={day} className={cn("flex justify-between gap-4 py-2.5 text-base sm:text-sm", day === today && "font-semibold")}>
          <dt>
            {DAY_LABELS[day]}
            {day === today ? <span className="sr-only"> (today)</span> : null}
          </dt>
          <dd className={cn("text-right", day !== today && "text-muted-foreground")}>{formatDay(hours[day])}</dd>
        </div>
      ))}
    </dl>
  )
}
