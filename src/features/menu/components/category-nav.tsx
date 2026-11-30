"use client"

import { useEffect, useRef, useState } from "react"
import { cn } from "cn"

/**
 * Sticky, horizontally scrollable category chips with item counts. Highlights the
 * category in view and keeps the active chip scrolled into the bar.
 * `stickyTop` offsets the bar below a sticky page header.
 */
export function CategoryNav({
  categories,
  stickyTop = "top-0",
}: {
  categories: { id: string; name: string; count?: number }[]
  stickyTop?: string
}) {
  const [active, setActive] = useState(categories[0]?.id ?? null)
  const barRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const sections = categories
      .map((c) => document.getElementById(`cat-${c.id}`))
      .filter((el): el is HTMLElement => Boolean(el))
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]) setActive(visible[0].target.id.replace(/^cat-/, ""))
      },
      { rootMargin: "-140px 0px -55% 0px" },
    )
    sections.forEach((s) => observer.observe(s))
    return () => observer.disconnect()
  }, [categories])

  useEffect(() => {
    const chip = barRef.current?.querySelector<HTMLElement>(`[data-cat="${active}"]`)
    chip?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" })
  }, [active])

  return (
    <nav
      aria-label="Menu categories"
      className={cn("sticky z-20 -mx-4 border-b border-black/5 bg-background/95 backdrop-blur sm:-mx-6", stickyTop)}
    >
      <div ref={barRef} className="safe-px flex gap-2 no-scrollbar overflow-x-auto py-3 sm:px-6">
        {categories.map((c) => (
          <a
            key={c.id}
            href={`#cat-${c.id}`}
            data-cat={c.id}
            aria-current={active === c.id ? "true" : undefined}
            className={cn(
              "pressable inline-flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap",
              active === c.id ? "bg-brand-black text-white shadow-sm" : "bg-muted text-muted-foreground hover:text-foreground",
            )}
          >
            {c.name}
            {c.count !== undefined ? <span className="ml-1 font-medium opacity-80">({c.count})</span> : null}
          </a>
        ))}
      </div>
    </nav>
  )
}
