"use client"

import { useSyncExternalStore } from "react"
import { cn } from "cn"
import { DAYS, DAY_LABELS, formatDay, localClock, openState, type DayKey, type OpeningHours } from "../hours-core"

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
  // Same box as the badge, so nothing next to it moves when the real status appears.
  if (!now) return <span className="inline-block h-6 w-[6.5rem]" aria-hidden />
  const state = openState(hours, timeZone, now)
  if (!state.known) return null
  return (
    <span
      className={cn(
        "pop inline-flex h-6 min-w-[6.5rem] items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold",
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
        <div key={day} className={cn("flex justify-between gap-4 py-3 text-sm", day === today && "font-semibold")}>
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
