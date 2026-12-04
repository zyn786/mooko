"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { UtensilsIcon } from "lucide-react"
import { cn } from "cn"

/**
 * iOS "large title → inline title": once the page header scrolls away, a frosted bar
 * slides down with the restaurant's name (and a Menu shortcut). Watches #profile-header.
 */
export function CompactTitleBar({ name, menuHref }: { name: string; menuHref: string | null }) {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const target = document.getElementById("profile-header")
    if (!target) return
    const observer = new IntersectionObserver(([entry]) => setShow(!entry!.isIntersecting), {
      rootMargin: "-56px 0px 0px 0px",
    })
    observer.observe(target)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      data-compact-bar
      aria-hidden={!show}
      inert={!show}
      className={cn(
        "safe-pt fixed inset-x-0 top-0 z-40 border-b border-black/5 bg-background/75 backdrop-blur-xl backdrop-saturate-150 transition-[transform,opacity] duration-300 ease-(--ease-ios) motion-reduce:transition-opacity",
        show ? "translate-y-0 opacity-100" : "-translate-y-full opacity-0",
      )}
    >
      <div className="safe-px mx-auto flex h-14 max-w-xl items-center justify-between gap-3">
        <p className="min-w-0 truncate font-heading text-base font-bold tracking-[-0.01em]">{name}</p>
        {menuHref ? (
          <Link
            href={menuHref}
            className="pressable relative hit-target inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full bg-brand-black px-3.5 text-sm font-semibold text-white"
            tabIndex={show ? 0 : -1}
          >
            <UtensilsIcon className="size-4" aria-hidden /> Menu
          </Link>
        ) : null}
      </div>
    </div>
  )
}
