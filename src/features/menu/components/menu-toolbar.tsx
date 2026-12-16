"use client"

import { useRef, type RefObject } from "react"
import { SearchIcon, XIcon } from "lucide-react"
import { Input } from "@/components/ui/input"
import { CategoryChipBar, type CategoryChip } from "./category-chip-bar"

/**
 * Pinned toolbar of the menu editor: search, and the category chip bar (CategoryChipBar; the chip of
 * the category on screen is active and centred, tapping a chip scrolls to it).
 */
export function MenuToolbar({
  query,
  onQuery,
  itemCount,
  categories,
  showChips,
  activeId,
  onAddCategory,
  scrollerRef,
  stickyRef,
}: {
  query: string
  onQuery: (value: string) => void
  itemCount: number
  categories: CategoryChip[]
  /** False while searching: the chip row is hidden (kept mounted for the bar controller). */
  showChips: boolean
  activeId?: string
  /** The pinned "+ Category" pill opens the Add category sheet. */
  onAddCategory: () => void
  scrollerRef: RefObject<HTMLElement | null>
  /** This toolbar is the sticky block (search + chips) the bar controller measures. */
  stickyRef: RefObject<HTMLDivElement | null>
}) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    // No bottom border: a full-width rule on a sticky bar draws a line across the page.
    <div ref={stickyRef} data-sticky-bar className="rise sticky top-[calc(3.25rem+1px+env(safe-area-inset-top))] z-20 -mx-5 space-y-2 bg-background px-5 pt-3 pb-2 lg:top-16 lg:mx-0 lg:bg-background lg:px-0 [--i:2]">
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
            placeholder={`Search ${itemCount} ${itemCount === 1 ? "item" : "items"}`}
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

      <CategoryChipBar
        categories={categories}
        activeId={activeId}
        onAddCategory={onAddCategory}
        scrollerRef={scrollerRef}
        hidden={!showChips}
      />
    </div>
  )
}

