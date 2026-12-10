"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { ArrowRightIcon } from "lucide-react"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { formatUpdateDate, UPDATES } from "@/config/updates"

const HASH = "#updates"

/**
 * Product updates panel (owner 2026-12-10: opens as a dialog, no separate page). Full screen on
 * phones, a right-side sheet from 640px. Opens whenever the URL hash becomes #updates, so every
 * "Updates" link is a plain link; the old /updates URL redirects to /#updates.
 * Content: src/config/updates.ts.
 */
export function UpdatesSheet() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const sync = () => {
      if (location.hash === HASH) setOpen(true)
    }
    sync()
    addEventListener("hashchange", sync)
    return () => removeEventListener("hashchange", sync)
  }, [])

  function onOpenChange(next: boolean) {
    setOpen(next)
    // Clear the hash so the same link opens the panel again next time.
    if (!next && location.hash === HASH) history.replaceState(null, "", location.pathname + location.search)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto border-0 bg-background p-0 sm:max-w-[34rem]">
        <div className="safe-pt">
          <div className="px-6 pt-16 pr-16 sm:px-8 sm:pt-20">
            <span className="ed-label">Updates</span>
            <SheetTitle className="mt-5 font-heading text-[40px] leading-[1] font-extrabold tracking-[-0.045em]">
              What&apos;s new.
            </SheetTitle>
            <SheetDescription className="mt-3 text-[16px] text-muted-foreground">
              Recent improvements for restaurants and their guests.
            </SheetDescription>
          </div>
        </div>

        <ol className="relative mx-6 mt-8 border-l border-black/10 pl-6 sm:mx-8">
          {UPDATES.map((u, i) => (
            <li key={u.slug} className="relative pb-9 last:pb-2">
              {/* Timeline dot: the newest entry is lime. */}
              <span
                aria-hidden
                className={`absolute top-1.5 -left-7.5 size-3 rounded-full ring-4 ring-background ${i === 0 ? "bg-brand-lime shadow-[inset_0_0_0_1px_rgb(17_17_17/0.25)]" : "bg-black/20"}`}
              />
              <article>
                <div className="flex flex-wrap items-center gap-2">
                  <time dateTime={u.date} className="text-[13px] font-semibold text-muted-foreground tabular-nums">
                    {formatUpdateDate(u.date)}
                  </time>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[12px] font-bold shadow-[inset_0_0_0_1px_rgb(17_17_17/0.1)]">
                    {u.tag}
                  </span>
                </div>
                <h3 className="mt-2 font-heading text-[22px] leading-tight font-extrabold tracking-[-0.03em]">{u.title}</h3>
                <p className="mt-2 text-[16px] text-foreground">{u.summary}</p>
                <div className="mt-2 space-y-2 text-[15px] text-muted-foreground">
                  {u.body.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </div>
              </article>
            </li>
          ))}
        </ol>

        <div className="safe-pb px-6 pt-6 pb-8 sm:px-8">
          <Link href="/register" className="ed-pill ed-pill-lime w-full justify-center sm:w-auto">
            Start free trial <ArrowRightIcon className="size-[18px]" aria-hidden />
          </Link>
        </div>
      </SheetContent>
    </Sheet>
  )
}
