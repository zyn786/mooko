"use client"

import { useSyncExternalStore } from "react"
import { cn } from "cn"
import {
  DAYS,
  DAY_LABELS,
  formatDay,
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

export function OpenBadge({ hours, timeZone }: { hours: OpeningHours; timeZone: string }) {
  const now = useNow()
  if (!now) return <span className="inline-block h-6 w-16" aria-hidden />
  const state = openState(hours, timeZone, now)
  if (!state.known) return null
  return (
    <span
      className={cn(
        "pop inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
        state.open ? "bg-brand-lime text-brand-black" : "bg-muted text-muted-foreground",
      )}
    >
      <span
        className={cn("size-1.5 rounded-full", state.open ? "bg-brand-black motion-safe:animate-pulse" : "bg-muted-foreground")}
      />
      {state.open ? "Open now" : "Closed now"}
    </span>
  )
}

/**
 * "Open until 11 PM" / "Closed · Opens 6 PM" for the meta line under the restaurant name
 * (client-only; renders nothing until the time is known, or when no hours are set).
 * `separator` is shown before the text, so a missing status leaves no dangling "·".
 */
export function OpenStatusText({
  hours,
  timeZone,
  separator,
}: {
  hours: OpeningHours
  timeZone: string
  separator?: React.ReactNode
}) {
  const now = useNow()
  if (!now) return null
  const status = statusLine(hours, timeZone, now)
  if (!status.known) return null
  return (
    <>
      {separator}
      <span className={status.open ? "font-semibold text-success" : undefined}>{status.text}</span>
    </>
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
