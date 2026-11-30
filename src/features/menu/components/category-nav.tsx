"use client"

import { useEffect, useRef, useState } from "react"
import { cn } from "cn"

/**
 * Sticky, horizontally scrollable category chips. Highlights the category in view
 * and keeps the active chip scrolled into the bar.
 */
export function CategoryNav({ categories }: { categories: { id: string; name: string }[] }) {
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
      { rootMargin: "-80px 0px -60% 0px" },
    )
    sections.forEach((s) => observer.observe(s))
    return () => observer.disconnect()
  }, [categories])

  useEffect(() => {
    const chip = barRef.current?.querySelector<HTMLElement>(`[data-cat="${active}"]`)
    chip?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" })
  }, [active])

  return (
    <nav aria-label="Menu categories" className="sticky top-0 z-20 -mx-4 border-b bg-white/95 backdrop-blur sm:-mx-6">
      <div ref={barRef} className="safe-px flex gap-2 overflow-x-auto py-3 [scrollbar-width:none] sm:px-6">
        {categories.map((c) => (
          <a
            key={c.id}
            href={`#cat-${c.id}`}
            data-cat={c.id}
            aria-current={active === c.id ? "true" : undefined}
            className={cn(
              "inline-flex min-h-10 shrink-0 items-center rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors",
              active === c.id ? "border-brand-black bg-brand-black text-white" : "bg-white hover:bg-muted",
            )}
          >
            {c.name}
          </a>
        ))}
      </div>
    </nav>
  )
}
