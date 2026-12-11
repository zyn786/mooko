"use client"

import Link from "next/link"
import { useMemo, useSyncExternalStore } from "react"
import { cn } from "cn"

// part-of-day greeting + short line
const PARTS = [
  { from: 5, hi: "Good morning", line: "Start your day right" },
  { from: 11, hi: "Good afternoon", line: "Lunch time" },
  { from: 16, hi: "Good evening", line: "Evening bites" },
  { from: 19, hi: "Good evening", line: "Dinner time" },
  { from: 22, hi: "Late night", line: "Still hungry?" },
]

/** hour at the RESTAURANT (not the guest's phone) */
function hourAt(tz: string, now: Date) {
  return Number(new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", hour12: false }).format(now)) % 24
}

// Minute clock: client only (null during SSR/hydration, the page HTML is cached), refreshed every 60s.
const subscribeMinute = (onChange: () => void) => {
  const id = setInterval(onChange, 60_000)
  return () => clearInterval(id)
}
const minuteSnapshot = () => Math.floor(Date.now() / 60_000)
const serverSnapshot = () => null

/** "42 dishes · 8 categories" (singulars handled). */
function countLine(dishes: number, categories: number) {
  const d = `${dishes} ${dishes === 1 ? "dish" : "dishes"}`
  return categories > 1 ? `${d} · ${categories} categories` : d
}

/**
 * One lime card, all of it one link to the menu: a time-of-day greeting line, "Explore the menu"
 * with a real count line, and up to 3 dish photos plus a "+N" chip.
 * `thumbs` = up to 3 small item photos (already sized, e.g. w_64,h_64).
 */
export function MenuHero({
  timezone,
  menuHref,
  thumbs = [],
  dishCount,
  categoryCount,
  className,
}: {
  timezone: string
  menuHref: string
  thumbs?: string[]
  dishCount: number
  categoryCount: number
  /** Placement only (e.g. grid column on wide screens). */
  className?: string
}) {
  const minute = useSyncExternalStore(subscribeMinute, minuteSnapshot, serverSnapshot)
  const s = useMemo(() => {
    if (minute === null) return null
    const h = hourAt(timezone, new Date(minute * 60_000))
    return [...PARTS].reverse().find((p) => h >= p.from) ?? PARTS[PARTS.length - 1]! // 0–4am = late night
  }, [minute, timezone])
  const shown = thumbs.slice(0, 3)
  const more = Math.max(0, dishCount - shown.length)

  return (
    <section aria-label="Menu" className={cn("rise [--i:1]", className)}>
      <Link
        href={menuHref}
        className="group pressable relative block overflow-hidden rounded-2xl bg-brand-lime bg-linear-to-b from-[#D6FA66] to-brand-lime text-brand-black ring-1 ring-black/10 ring-inset hover:from-brand-lime hover:to-brand-lime-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <span
          aria-hidden="true"
          className="anim-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent"
        />
        <span className="mh-late relative z-10 block min-h-[0.6875rem] px-4 pt-3 text-[0.6875rem] leading-none font-bold tracking-[0.1em] text-brand-black/60 uppercase">
          {s && (
            <>
              {s.hi} 👋{" "}
              <span className="mx-0.5" aria-hidden="true">
                ·
              </span>{" "}
              {s.line}
            </>
          )}
        </span>
        <span className="relative z-10 flex min-h-[3.75rem] items-center justify-between gap-3 px-4 pt-2.5 pb-3.5">
          <span className="flex min-w-0 items-center gap-3">
            <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-black text-brand-lime">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-5"
              >
                <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
                <path d="M7 2v20" />
                <path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
              </svg>
            </span>
            <span className="min-w-0">
              <span className="block font-heading text-lg leading-tight font-bold">Explore the menu</span>
              <span className="mt-0.5 block truncate text-[0.8125rem] leading-tight font-medium text-brand-black/65">
                {countLine(dishCount, categoryCount)}
              </span>
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-2" aria-hidden="true">
            {shown.length || more ? (
              <span className="flex -space-x-2.5 max-[419px]:hidden">
                {shown.map((src) => (
                  // eslint-disable-next-line @next/next/no-img-element -- Cloudinary thumbnail, already sized
                  <img
                    key={src}
                    src={src}
                    alt=""
                    width={32}
                    height={32}
                    className="size-8 rounded-full border-2 border-brand-lime bg-white object-cover"
                  />
                ))}
                {more > 0 ? (
                  <span className="grid h-8 min-w-8 place-items-center rounded-full border-2 border-brand-lime bg-brand-black px-1.5 text-[0.6875rem] leading-none font-bold text-brand-lime tabular-nums">
                    {more > 99 ? "99+" : `+${more}`}
                  </span>
                ) : null}
              </span>
            ) : null}
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-5 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"
            >
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
          </span>
        </span>
      </Link>
    </section>
  )
}