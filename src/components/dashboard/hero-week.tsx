"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowRightIcon, InfoIcon } from "lucide-react"

export type HeroStat = { label: string; value: number; definition: string }

const fmt = new Intl.NumberFormat("en")

/**
 * "Last 7 days" inside the home hero: four stat tiles. Desktop explains them with hover tooltips
 * (title); below lg an (i) button opens the same text as a panel. Both read `definition`, so the
 * tooltip and the panel can't drift apart.
 */
export function HeroWeek({ stats }: { stats: HeroStat[] }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative mt-4 border-t border-white/10 pt-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-0.5">
          <h2 className="text-[0.8125rem] font-semibold text-white/70 lg:text-xs lg:font-medium lg:tracking-wide lg:text-white/60 lg:uppercase">
            Last 7 days
          </h2>
          {/* -my-1: 44px tap area without making the row taller. */}
          <button
            type="button"
            aria-label="What do these numbers mean?"
            aria-expanded={open}
            aria-controls="stat-defs"
            onClick={() => setOpen((o) => !o)}
            className="pressable -my-1 grid size-11 shrink-0 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-brand-lime aria-expanded:bg-white/10 aria-expanded:text-white lg:hidden"
          >
            <InfoIcon className="size-4" aria-hidden />
          </button>
        </div>
        <Link
          href="/dashboard/analytics"
          className="relative hit-target inline-flex min-h-9 items-center gap-1 rounded-full px-2 text-xs font-semibold text-brand-lime hover:bg-white/10"
        >
          Full analytics <ArrowRightIcon className="size-3.5" aria-hidden />
        </Link>
      </div>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4 [&>*]:min-w-0">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-2xl bg-white/[0.06] px-3.5 py-3 ring-1 ring-white/10 max-sm:px-3 max-sm:py-2.5"
            title={s.definition}
          >
            <dt className="text-xs break-words text-white/60">{s.label}</dt>
            <dd className="mt-0.5 font-heading text-2xl leading-tight font-extrabold tabular-nums">
              {fmt.format(s.value)}
            </dd>
          </div>
        ))}
      </dl>
      <dl
        id="stat-defs"
        hidden={!open}
        className="mt-2 space-y-2.5 rounded-2xl bg-white/[0.06] px-3.5 py-3 text-[13px] leading-snug text-white/70 ring-1 ring-white/10 lg:hidden"
      >
        {stats.map((s) => (
          <div key={s.label}>
            <dt className="font-semibold text-white">{s.label}</dt>
            <dd>{s.definition}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
