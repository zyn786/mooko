"use client"

import { useEffect, useRef, useState } from "react"
import { SearchIcon, XIcon } from "lucide-react"
import { cn } from "cn"
import { Input } from "@/components/ui/input"

type ChipCategory = { id: string; name: string; count: number }

const anchorId = (id: string) => `category-${id}`

/**
 * Pinned toolbar of the menu editor: search, and a row of category chips. The chip of the category
 * on screen is highlighted (and kept in view in the chip row); tapping a chip scrolls to it.
 */
export function MenuToolbar({
  query,
  onQuery,
  itemCount,
  categories,
  showChips,
}: {
  query: string
  onQuery: (value: string) => void
  itemCount: number
  categories: ChipCategory[]
  showChips: boolean
}) {
  const spied = useActiveCategory(showChips ? categories.map((c) => c.id) : [])
  // A tapped chip stays highlighted until the user scrolls again (its card may not reach the top).
  const [pinned, setPinned] = useState<string | null>(null)
  const activeId = pinned ?? spied
  const navRef = useRef<HTMLElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Keep the active chip visible in the horizontally scrolling row.
  useEffect(() => {
    const nav = navRef.current
    const chip = activeId ? nav?.querySelector<HTMLElement>(`[data-chip="${activeId}"]`) : null
    if (!nav || !chip) return
    const left = chip.offsetLeft - nav.offsetLeft
    if (left < nav.scrollLeft || left + chip.offsetWidth > nav.scrollLeft + nav.clientWidth) {
      nav.scrollTo({ left: Math.max(0, left - 16), behavior: prefersReducedMotion() ? "auto" : "smooth" })
    }
  }, [activeId])

  // Wheel, touch or keys mean the user scrolls on their own again: follow the page.
  useEffect(() => {
    if (!pinned) return
    const release = () => setPinned(null)
    const events = ["wheel", "touchstart", "keydown"] as const
    for (const e of events) window.addEventListener(e, release, { passive: true, once: true })
    return () => {
      for (const e of events) window.removeEventListener(e, release)
    }
  }, [pinned])

  function jump(event: React.MouseEvent<HTMLAnchorElement>, id: string) {
    const target = document.getElementById(anchorId(id))
    if (!target) return
    event.preventDefault()
    setPinned(id)
    target.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" })
    history.replaceState(null, "", `#${anchorId(id)}`)
  }

  return (
    // No bottom border: a full-width rule on a sticky bar draws a line across the page.
    <div className="rise sticky top-[calc(3.25rem+1px+env(safe-area-inset-top))] z-20 -mx-5 space-y-2 bg-background px-5 pt-3 pb-2 lg:top-0 lg:mx-0 lg:bg-background lg:px-0 [--i:2]">
      {itemCount > 0 ? (
        <div className="relative">
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape" && query) {
                e.preventDefault()
                onQuery("")
              }
            }}
            placeholder={`Search ${itemCount} items`}
            aria-label="Search menu items"
            className="h-11 rounded-full bg-white pr-12 pl-10 [&::-webkit-search-cancel-button]:appearance-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                onQuery("")
                inputRef.current?.focus()
              }}
              aria-label="Clear search"
              className="absolute top-1/2 right-1 grid size-9 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <XIcon className="size-4" aria-hidden />
            </button>
          ) : null}
        </div>
      ) : null}

      {showChips ? (
        <nav
          ref={navRef}
          aria-label="Jump to category"
          className="no-scrollbar relative -mx-5 overflow-x-auto px-5 py-0.5 lg:mx-0 lg:px-0"
        >
          <ul className="flex w-max gap-2">
            {categories.map((c) => {
              const active = c.id === activeId
              return (
                <li key={c.id}>
                  <a
                    href={`#${anchorId(c.id)}`}
                    data-chip={c.id}
                    onClick={(e) => jump(e, c.id)}
                    aria-current={active ? "location" : undefined}
                    className={cn(
                      "pressable relative hit-target inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors",
                      active ? "border-brand-black bg-brand-black text-white" : "bg-white hover:border-brand-black/30",
                    )}
                  >
                    {c.name}
                    <span className={cn("text-xs tabular-nums", active ? "text-white/70" : "text-muted-foreground")}>
                      {c.count}
                    </span>
                  </a>
                </li>
              )
            })}
          </ul>
        </nav>
      ) : null}
    </div>
  )
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

/**
 * The category whose card is nearest the top of the viewport, just under the sticky bars.
 * Watches each card with an IntersectionObserver over a band at the top of the screen.
 */
function useActiveCategory(ids: string[]): string | null {
  const [active, setActive] = useState<string | null>(null)
  const key = ids.join(",")

  useEffect(() => {
    if (!ids.length) return
    const visible = new Set<string>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.id.slice("category-".length)
          if (entry.isIntersecting) visible.add(id)
          else visible.delete(id)
        }
        pick()
      },
      // Band from just under the sticky header + toolbar down to 60% of the screen.
      { rootMargin: "-160px 0px -40% 0px" },
    )

    function pick() {
      // At the very bottom the last cards can't reach the band: take the last one on screen.
      const root = document.documentElement
      if (window.scrollY > 0 && window.innerHeight + window.scrollY >= root.scrollHeight - 2) {
        const last = [...ids].reverse().find((id) => {
          const top = document.getElementById(anchorId(id))?.getBoundingClientRect().top
          return top !== undefined && top < window.innerHeight - 80
        })
        if (last) return setActive(last)
      }
      // First card (in menu order) inside the band; keep the last one while between cards.
      const first = ids.find((id) => visible.has(id))
      if (first) setActive(first)
    }

    for (const id of ids) {
      const el = document.getElementById(anchorId(id))
      if (el) observer.observe(el)
    }
    window.addEventListener("scrollend", pick)
    return () => {
      observer.disconnect()
      window.removeEventListener("scrollend", pick)
    }
    // `key` stands for `ids` (a new array every render).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return ids.includes(active ?? "") ? active : (ids[0] ?? null)
}
