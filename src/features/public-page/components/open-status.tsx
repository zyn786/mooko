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
 * Status pill on the dark cover of the guest page: "● Open until 10 PM" (green dot that pings) or
 * "● Closed · Opens 9 AM" (grey dot, still). Client-only; nothing until the time is known or when
 * no hours are set. It sits in an absolutely placed row, so appearing moves nothing.
 */
export function CoverStatusPill({ hours, timeZone }: { hours: OpeningHours; timeZone: string }) {
  const now = useNow()
  if (!now) return null
  const status = statusLine(hours, timeZone, now)
  if (!status.known) return null
  return (
    <span
      role="status"
      className="relative z-10 inline-flex h-7 min-w-0 items-center gap-1.5 rounded-full bg-black/65 px-2.5 text-[0.6875rem] font-medium text-white ring-1 ring-white/20 backdrop-blur-md"
    >
      <span aria-hidden className="relative flex size-1.5 shrink-0">
        {status.open ? (
          <span className="absolute inline-flex size-full rounded-full bg-emerald-400 opacity-75 motion-safe:animate-ping" />
        ) : null}
        <span className={cn("relative inline-flex size-1.5 rounded-full", status.open ? "bg-emerald-400" : "bg-white/45")} />
      </span>
      <span className="truncate">{status.text}</span>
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
  dot = false,
  pill = false,
}: {
  hours: OpeningHours
  timeZone: string
  separator?: React.ReactNode
  /** Leading status dot (green open, grey closed) when the status stands on its own line. */
  dot?: boolean
  /** A soft pill with a dot ("● Open until 10 PM"), e.g. beside the logo on phones. */
  pill?: boolean
}) {
  const now = useNow()
  if (!now) return null
  const status = statusLine(hours, timeZone, now)
  if (!status.known) return null
  if (pill) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.8125rem] leading-5 font-semibold ring-1 ring-inset",
          status.open ? "bg-success/10 text-success ring-success/20" : "bg-muted text-muted-foreground ring-black/[0.05]",
        )}
      >
        <span aria-hidden className={cn("size-1.5 rounded-full", status.open ? "bg-success" : "bg-muted-foreground/60")} />
        {status.text}
      </span>
    )
  }
  return (
    <>
      {separator}
      {dot ? (
        <span
          aria-hidden
          className={cn(
            "mr-1.5 inline-block size-2 rounded-full align-middle",
            status.open ? "bg-success" : "bg-muted-foreground/50",
          )}
        />
      ) : null}
      <span className={status.open ? "font-semibold text-success" : "text-muted-foreground"}>{status.text}</span>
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
