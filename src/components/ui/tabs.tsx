"use client"

import { useCallback, useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from "react"
import { usePathname, useSearchParams } from "next/navigation"
import { cn } from "cn"

export type TabItem = {
  value: string
  label: string
  /** Shown after the label (item counts). */
  count?: number
  /** Something to do in there: a dot after the label, read out as these words. */
  alert?: string
  /** A filter tab (e.g. "Sold out"): outlined so it reads as a filter, not a section. */
  filter?: boolean
}

/**
 * Selected tab kept in the URL (`?<param>=`), so refresh and Back land on the same tab. Changing it
 * uses the History API: no server round trip, the tab switches in the same frame.
 */
export function useTabParam(param: string, values: readonly string[], fallback: string) {
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const raw = searchParams.get(param)
  const value = raw !== null && values.includes(raw) ? raw : fallback
  const set = useCallback(
    (next: string) => {
      const params = new URLSearchParams(window.location.search)
      if (next === fallback) params.delete(param)
      else params.set(param, next)
      const qs = params.toString()
      window.history.replaceState(null, "", `${pathname}${qs ? `?${qs}` : ""}${window.location.hash}`)
    },
    [param, fallback, pathname],
  )
  return [value, set] as const
}

const TAB =
  "pressable relative hit-target inline-flex h-9 shrink-0 touch-manipulation items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
const ON = "border-brand-black bg-brand-black text-white"
const OFF = "border-border bg-white text-foreground hover:border-brand-black/30"
const FILTER_OFF = "border-dashed border-input bg-white text-foreground hover:border-brand-black/40"

/**
 * One row of tabs that scrolls sideways when it doesn't fit (phones) and keeps the selected tab in
 * view. Keyboard: ←/→ move and select, Home/End jump. Panels use `tabPanelProps(id, value)`.
 * `end` is pinned after the tabs (e.g. "+ Category").
 */
export function Tabs({
  label,
  items,
  value,
  onChange,
  idBase,
  end,
  segmented = false,
  className,
}: {
  /** Accessible name of the tab list. */
  label: string
  items: TabItem[]
  value: string
  onChange: (value: string) => void
  /** Shared with `tabPanelProps` so tabs and panels reference each other. */
  idBase: string
  end?: ReactNode
  /** A few short tabs sharing one pill, each the same width. */
  segmented?: boolean
  className?: string
}) {
  const scroller = useRef<HTMLDivElement>(null)
  const refs = useRef(new Map<string, HTMLButtonElement>())

  // Keep the selected tab in view, horizontally only (never scrolls the page).
  useEffect(() => {
    const box = scroller.current
    const tab = refs.current.get(value)
    if (!box || !tab) return
    const left = tab.offsetLeft - box.offsetLeft
    const right = left + tab.offsetWidth
    if (left < box.scrollLeft + 16) box.scrollTo({ left: Math.max(0, left - 16), behavior: "instant" })
    else if (right > box.scrollLeft + box.clientWidth - 16)
      box.scrollTo({ left: right - box.clientWidth + 16, behavior: "instant" })
  }, [value])

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const i = items.findIndex((t) => t.value === value)
    let next = -1
    if (e.key === "ArrowRight") next = (i + 1) % items.length
    else if (e.key === "ArrowLeft") next = (i - 1 + items.length) % items.length
    else if (e.key === "Home") next = 0
    else if (e.key === "End") next = items.length - 1
    if (next < 0) return
    e.preventDefault()
    onChange(items[next].value)
    refs.current.get(items[next].value)?.focus()
  }

  return (
    <div className={cn("flex min-w-0 items-center gap-2", className)}>
      <div
        ref={scroller}
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
        // py-1 keeps the tabs' 44px tap areas inside the scroller (overflow clips them).
        className={cn(
          "flex min-w-0 flex-1",
          segmented
            ? "gap-1 rounded-full border bg-white p-1"
            : "-my-1 gap-1.5 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        )}
      >
        {items.map((t) => {
          const on = t.value === value
          return (
            <button
              key={t.value}
              ref={(el) => {
                if (el) refs.current.set(t.value, el)
                else refs.current.delete(t.value)
              }}
              type="button"
              role="tab"
              id={`${idBase}-tab-${t.value}`}
              aria-selected={on}
              aria-controls={`${idBase}-panel`}
              tabIndex={on ? 0 : -1}
              onClick={() => onChange(t.value)}
              className={cn(
                TAB,
                segmented && "h-11 min-w-0 flex-1 justify-center border-transparent px-2",
                on ? ON : t.filter ? FILTER_OFF : OFF,
                segmented && !on && "border-transparent text-muted-foreground hover:border-transparent hover:text-foreground",
              )}
            >
              {t.label}
              {t.count !== undefined ? (
                <span className={cn("text-xs tabular-nums", on ? "text-white/75" : "text-muted-foreground")}>{t.count}</span>
              ) : null}
              {t.alert ? (
                <span className="size-2 shrink-0 rounded-full bg-warning">
                  <span className="sr-only">{t.alert}</span>
                </span>
              ) : null}
            </button>
          )
        })}
      </div>
      {end}
    </div>
  )
}

/** Props for the panel the tabs control (one panel whose content follows the selected tab). */
export function tabPanelProps(idBase: string, value: string) {
  return { role: "tabpanel" as const, id: `${idBase}-panel`, "aria-labelledby": `${idBase}-tab-${value}` }
}

/** Stable id base for a Tabs + panel pair. */
export function useTabsId() {
  return useId().replace(/:/g, "")
}
