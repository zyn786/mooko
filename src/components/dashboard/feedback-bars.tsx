"use client"

import { useEffect, useRef, useState } from "react"
import { cn } from "cn"

const barDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })
const fmtDay = (day: string) => barDay.format(new Date(`${day}T00:00:00Z`))

/**
 * Feedback received per day (restaurant's calendar), last 30 days. Text summary for screen readers.
 * Drag a finger (or the mouse with a button held) across the bars to read a day in the middle
 * label; desktop hover keeps the native title tooltips.
 */
export function FeedbackBars({ days }: { days: { day: string; count: number }[] }) {
  const [active, setActive] = useState<number | null>(null)
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  if (!days.length) return null
  const max = Math.max(1, ...days.map((d) => d.count))
  const total = days.reduce((s, d) => s + d.count, 0)
  // The card states the count above the chart; at rest the middle label just names the span.
  const fallback = "Last 30 days"

  const show = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const i = Math.min(days.length - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * days.length)))
    setActive(i)
  }
  const hide = () => {
    window.clearTimeout(timer.current)
    setActive(null)
  }
  const day = active !== null ? days[active] : null
  const label = day
    ? `${fmtDay(day.day)} · ${day.count > 0 ? `${day.count} ${day.count === 1 ? "feedback" : "feedbacks"}` : "none"}`
    : fallback

  return (
    <figure className="mb-4 border-b pb-4">
      <figcaption className="sr-only">
        {total} feedback in the last {days.length} days
      </figcaption>
      <div
        aria-hidden
        className="flex h-14 touch-pan-y items-end gap-0.5 select-none"
        onPointerDown={(e) => {
          window.clearTimeout(timer.current)
          show(e)
        }}
        onPointerMove={(e) => {
          if (e.buttons || e.pointerType === "touch") show(e)
        }}
        onPointerUp={() => {
          window.clearTimeout(timer.current)
          timer.current = window.setTimeout(() => setActive(null), 1600)
        }}
        // The browser took over (vertical scroll): back to the total right away.
        onPointerCancel={hide}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") hide()
        }}
      >
        {days.map((d, i) => (
          <div
            key={d.day}
            title={`${fmtDay(d.day)}: ${d.count}`}
            data-active={active === i}
            style={{ height: `${d.count ? Math.max(10, (d.count / max) * 100) : 4}%` }}
            className={cn(
              "flex-1 rounded-t-[3px] data-[active=true]:bg-brand-black",
              i === days.length - 1 ? "bg-brand-lime-strong" : d.count ? "bg-brand-black/70" : "bg-muted",
            )}
          />
        ))}
      </div>
      <div aria-hidden className="mt-1.5 flex justify-between text-xs text-muted-foreground">
        <span>{fmtDay(days[0]!.day)}</span>
        <span
          data-live={day !== null}
          className="tabular-nums transition-colors data-[live=true]:font-semibold data-[live=true]:text-foreground"
        >
          {label}
        </span>
        <span>{fmtDay(days[days.length - 1]!.day)}</span>
      </div>
    </figure>
  )
}
