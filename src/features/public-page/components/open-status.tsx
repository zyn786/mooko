"use client"

import { useSyncExternalStore } from "react"
import { cn } from "cn"
import {
  DAYS,
  DAY_LABELS,
  formatDay,
  localClock,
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

/**
 * Status pill on the dark cover of the guest page: "● Open until 10 PM" (green dot), "● Closes in
 * 12 min" (amber dot) or "● Closed · Opens 9 AM" (grey dot). Client-only; nothing until the time is
 * known or when no hours are set. It sits in an absolutely placed row, so appearing moves nothing.
 * Not a live region: a screen reader would read the countdown out every minute.
 */
export function CoverStatusPill({ hours, timeZone }: { hours: OpeningHours; timeZone: string }) {
  const now = useNow()
  if (!now) return null
  const status = statusLine(hours, timeZone, now)
  if (!status.known) return null
  return (
    <span
      // No blur and no pulsing dot (house rules: borders over blur, no idle loops); a solid dark pill.
      className="relative z-10 inline-flex h-7 min-w-0 items-center gap-1.5 rounded-full bg-black/80 px-2.5 text-[0.75rem] font-medium text-white ring-1 ring-white/20"
    >
      <span
        aria-hidden
        className={cn("inline-flex size-1.5 shrink-0 rounded-full", status.soon ? "bg-amber-400" : status.open ? "bg-emerald-400" : "bg-white/45")}
      />
      <span className="truncate">{status.text}</span>
    </span>
  )
}

/** "Today: 9:00 AM – 11:00 PM" in the restaurant's time zone (client-only). */
export function TodayHours({ hours, timeZone }: { hours: OpeningHours; timeZone: string }) {
  const now = useNow()
  if (!now) return <span className="inline-block h-4 w-28" aria-hidden />
  const today = localClock(now, timeZone).day
  return <>Today: {formatDay(hours[today])}</>
}

export function HoursList({ hours, timeZone }: { hours: OpeningHours; timeZone: string }) {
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
