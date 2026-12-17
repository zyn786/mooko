"use client"

import { useRef } from "react"
import { PlusIcon, SearchIcon, XIcon } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Tabs, type TabItem } from "@/components/ui/tabs"

/**
 * Menu search (scrolls away with the page) and the category tabs, which stay pinned under the
 * top bar: on phones they are the only sticky row. While searching, the tabs step aside and the
 * results come from every category.
 */
export function MenuSearch({
  query,
  onQuery,
  itemCount,
}: {
  query: string
  onQuery: (value: string) => void
  itemCount: number
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  if (itemCount === 0) return null
  return (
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
        placeholder={`Search all ${itemCount} ${itemCount === 1 ? "item" : "items"}`}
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
          className="absolute top-1/2 right-0 grid size-11 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <XIcon className="size-4" aria-hidden />
        </button>
      ) : null}
    </div>
  )
}

export function MenuTabsBar({
  tabs,
  value,
  onChange,
  idBase,
  onAddCategory,
}: {
  tabs: TabItem[]
  value: string
  onChange: (value: string) => void
  idBase: string
  /** "+ Category" pinned at the end of the row (owners and managers). */
  onAddCategory?: () => void
}) {
  return (
    // Sticky under the top bar (phones 52px + 1px border; desktop 64px). No bottom rule: a full-width
    // line on a sticky bar draws across the page.
    <div className="sticky top-[calc(3.25rem+1px+env(safe-area-inset-top))] z-20 -mx-5 bg-background px-5 py-2 lg:top-16 lg:mx-0 lg:px-0">
      <Tabs
        label="Menu categories"
        items={tabs}
        value={value}
        onChange={onChange}
        idBase={idBase}
        end={
          onAddCategory ? (
            <button
              type="button"
              aria-label="Add category"
              onClick={onAddCategory}
              className="pressable relative hit-target inline-flex h-9 shrink-0 touch-manipulation items-center gap-1 rounded-full border border-brand-black bg-brand-lime px-3.5 text-sm font-semibold whitespace-nowrap text-brand-black transition-colors hover:bg-brand-lime/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <PlusIcon className="size-4" aria-hidden /> Category
            </button>
          ) : null
        }
      />
    </div>
  )
}
