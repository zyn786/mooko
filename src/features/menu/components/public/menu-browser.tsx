"use client"

import { memo, useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import Link from "next/link"
import {
  ArrowLeftIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  FlameIcon,
  PlusIcon,
  SearchIcon,
  TimerIcon,
  UsersIcon,
  UtensilsIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react"
import { cn } from "cn"
import { Input } from "@/components/ui/input"
import { cldUrl } from "@/lib/cloudinary-url"
import { formatMoney } from "@/lib/money"
import { itemPriceLabel, servingLabel } from "../../format"
import type { MenuCategory, MenuItem } from "../../queries"
import { dietaryOptions, matchesMenuFilter } from "../../diet"
import { TAG_LABEL, type MenuTag } from "../../tags"
import { useCategoryBarSync } from "../category-chip-bar"
import { TagPills } from "../tag-pills"
import { ItemSheet } from "./item-sheet"

/** Accent- and case-insensitive matching ("cafe" finds "Café"). */
const fold = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()

/** Each category section has `id="menu-<category id>"` (chip anchors). */
const SECTION_PREFIX = "menu-"
const sectionId = (id: string) => `${SECTION_PREFIX}${id}`
const countLabel = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}
const smooth = (): ScrollBehavior => (reducedMotion() ? "auto" : "smooth")

/** Whole percent off (integer math: 1 - 1156/1445 is 0.1999… in floating point). 0 = no discount. */
function percentOff(item: Pick<MenuItem, "priceMinor" | "regularPriceMinor">) {
  const regular = item.regularPriceMinor
  if (!regular || regular <= item.priceMinor) return 0
  return Math.round(((regular - item.priceMinor) * 100) / regular)
}

export function MenuBrowser({
  categories,
  restaurantName,
  restaurantSlug,
  itemAction,
  orderCounts,
  notice,
}: {
  categories: MenuCategory[]
  restaurantName: string
  restaurantSlug: string
  /** V2 table orders: the item sheet's footer (option picker and "Add"). */
  itemAction?: (item: MenuItem, close: () => void) => ReactNode
  /** V2 table orders: how many of each item are in the order. Cards then show "+" or the count. */
  orderCounts?: ReadonlyMap<string, number>
  /** V2 table orders: a line under the bar ("Ordering for Table 4"), so the page opens like /b's menu. */
  notice?: ReactNode
}) {
  const [query, setQuery] = useState("")
  const [selected, setSelected] = useState<MenuItem | null>(null)
  const deferred = useDeferredValue(query)
  const searchRef = useRef<HTMLInputElement>(null)

  // A guest can type before the page is interactive (slow phones, Safari). React keeps the
  // server value ("") and would ignore that text, so adopt it once hydrated.
  useEffect(() => {
    const typed = searchRef.current?.value
    if (typed) setQuery(typed)
  }, [])

  // Sold-out items go to the end of their category (stable: the owner's order is kept otherwise).
  const sections = useMemo(
    () =>
      categories.map((c) => ({
        ...c,
        items: [...c.items.filter((i) => i.isAvailable), ...c.items.filter((i) => !i.isAvailable)],
      })),
    [categories],
  )
  const allItems = useMemo(() => sections.flatMap((c) => c.items.map((item) => ({ item, category: c.name }))), [sections])
  const featured = useMemo(() => allItems.filter((x) => x.item.isFeatured).map((x) => x.item), [allItems])
  const categoryOf = useMemo(() => new Map(allItems.map((x) => [x.item.id, x.category])), [allItems])
  // Search text per item: name, description and tag labels (folded once, not on every keystroke).
  const haystack = useMemo(
    () =>
      new Map(
        allItems.map(({ item }) => [
          item.id,
          fold(`${item.name} ${item.description ?? ""} ${item.tags.map((t) => TAG_LABEL[t]).join(" ")}`),
        ]),
      ),
    [allItems],
  )
  // One offer banner when every item has the same discount; otherwise a tag per discounted item.
  const offer = useMemo(() => {
    const first = allItems[0] ? percentOff(allItems[0].item) : 0
    return first > 0 && allItems.every(({ item }) => percentOff(item) === first) ? first : null
  }, [allItems])

  // Dietary chips: only for tags some item on this menu carries (no chip that would find nothing).
  const dietOptions = useMemo(() => dietaryOptions(allItems.map(({ item }) => item)), [allItems])
  const [diet, setDiet] = useState<MenuTag | null>(null)

  const q = fold(deferred.trim())
  // Search and the dietary chip narrow the same list; either one hides the category chips.
  const searching = q !== "" || diet !== null
  const matches = useMemo(
    () => (item: MenuItem) => matchesMenuFilter(item, haystack.get(item.id)!, q, diet),
    [q, diet, haystack],
  )
  const counts = useMemo(() => {
    if (!searching) return null
    const perSection = new Map<string, number>()
    let total = 0
    for (const c of sections) {
      const n = c.items.filter(matches).length
      perSection.set(c.id, n)
      total += n
    }
    return { perSection, total }
  }, [searching, sections, matches])

  const hasItems = allItems.length > 0
  const hasChips = sections.length > 1
  // Chips follow the page: tapping one scrolls to its section, scrolling moves the highlight.
  const { scrollerRef, stickyRef, activeId } = useCategoryBarSync(sections[0]?.id, hasChips, { sectionId })

  function clearSearch() {
    setQuery("")
    setDiet(null)
    searchRef.current?.focus()
  }

  return (
    <>
      {/* Bar (owner design 2026-12-06): back · restaurant name + "Menu · N items" · search button.
          Solid (base design: no blur). Its hairline and the search button fade in on scroll via a
          scroll-driven animation (globals.css .menu-bar), so no scroll listener. */}
      <header className="menu-bar safe-px safe-pt sticky top-0 z-30 border-b bg-background sm:px-6">
        <div className="grid h-14 grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center gap-3">
          <Link
            href={`/b/${restaurantSlug}`}
            className="pressable grid size-11 place-items-center rounded-full border bg-white transition-colors hover:bg-muted"
            aria-label={`Back to ${restaurantName}`}
          >
            <ArrowLeftIcon className="size-5" aria-hidden />
          </Link>
          <h1 className="flex min-w-0 flex-col items-center text-center">
            <span className="max-w-full truncate font-heading text-[1.0625rem] leading-5 font-semibold tracking-[-0.01em]">
              {restaurantName}
            </span>
            <span className="sr-only"> · </span>
            <span className="text-xs leading-4 font-normal text-muted-foreground tabular-nums">
              Menu{hasItems ? ` · ${countLabel(allItems.length, "item", "items")}` : ""}
            </span>
          </h1>
          {hasItems ? (
            <button
              type="button"
              aria-label="Search the menu"
              onClick={() => {
                window.scrollTo({ top: 0, behavior: smooth() })
                searchRef.current?.focus({ preventScroll: true })
              }}
              className="menu-bar-search pressable grid size-11 place-items-center rounded-full hover:bg-muted"
            >
              <SearchIcon className="size-5" aria-hidden />
            </button>
          ) : (
            <span aria-hidden />
          )}
        </div>
      </header>
      {notice}

      {hasItems ? (
        // Not sticky: scrolls away with the page; the bar's search button brings it back. Works
        // before hydration (text typed early is adopted, see the effect above).
        <form
          role="search"
          className="safe-px pt-1 pb-3 sm:px-6"
          onSubmit={(e) => {
            e.preventDefault()
            searchRef.current?.blur()
          }}
        >
          <div className="relative">
            <SearchIcon
              className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              ref={searchRef}
              type="search"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={query}
              onChange={(e) => {
                // Starting a search from far down the menu: show the results from the top.
                if (!query && e.target.value) window.scrollTo({ top: 0, behavior: "instant" })
                setQuery(e.target.value)
              }}
              onKeyDown={(e) => {
                if (e.key !== "Escape") return
                if (query) setQuery("")
                else e.currentTarget.blur()
              }}
              placeholder="Search dishes and drinks"
              aria-label="Search the menu"
              className="h-11 scroll-mt-[calc(4.5rem+env(safe-area-inset-top))] rounded-full bg-white pr-12 pl-11 text-base [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button
                type="button"
                onClick={clearSearch}
                className="pressable absolute top-1/2 right-1 grid size-10 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Clear search"
              >
                <XIcon className="size-5" aria-hidden />
              </button>
            ) : null}
          </div>
          {dietOptions.length ? (
            <div role="group" aria-label="Show only" className="flex flex-wrap gap-2 pt-3">
              {dietOptions.map((t) => {
                const on = diet === t
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      if (!on) window.scrollTo({ top: 0, behavior: "instant" })
                      setDiet(on ? null : t)
                    }}
                    className={cn(CHIP, on ? "border-brand-black bg-brand-black text-white" : "bg-white hover:bg-muted")}
                  >
                    {on ? <CheckIcon className="-ml-0.5 mr-1 size-4" aria-hidden /> : null}
                    {TAG_LABEL[t]}
                  </button>
                )
              })}
            </div>
          ) : null}
          <p role="status" aria-live="polite" hidden={!searching} className="px-1 pt-2 text-sm text-muted-foreground">
            {counts && counts.total > 0
              ? [
                  `${counts.total} ${diet ? `${TAG_LABEL[diet].toLowerCase()} ` : ""}${counts.total === 1 ? "dish" : "dishes"}`,
                  q ? ` match “${deferred.trim()}”` : "",
                ].join("")
              : ""}
          </p>
        </form>
      ) : null}

      {hasItems && offer !== null ? (
        <div hidden={searching} className="safe-px pb-3 sm:px-6">
          <p className="flex items-center gap-2.5 rounded-xl bg-brand-lime/25 px-3 py-2 text-sm text-brand-black">
            <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-black text-xs font-bold text-brand-lime">
              %
            </span>
            <span>
              <b>{offer}% off every item</b> · already applied
            </span>
          </p>
        </div>
      ) : null}

      {!hasItems ? (
        <EmptyMenu />
      ) : (
        <div className="safe-px flex flex-col gap-4 pb-10 sm:px-6">
          {hasChips ? (
            <ChipRail
              stickyRef={stickyRef}
              scrollerRef={scrollerRef}
              hidden={searching}
              sections={sections}
              activeId={activeId}
            />
          ) : null}
          {featured.length ? (
            <FeaturedCarousel items={featured} categoryOf={categoryOf} tag={offer === null} hidden={searching} onSelect={setSelected} />
          ) : null}

          {sections.map((category, ci) => {
            const found = counts?.perSection.get(category.id)
            return (
              <section
                key={category.id}
                id={sectionId(category.id)}
                aria-label={category.name}
                hidden={found === 0}
                className="flex scroll-mt-[calc(7rem+1px+env(safe-area-inset-top))] flex-col gap-3 pt-2 max-sm:scroll-mt-[calc(6.5rem+1px+env(safe-area-inset-top))]"
              >
                <div>
                  <SectionHead
                    title={category.name}
                    count={found !== undefined ? `${found} found` : countLabel(category.items.length, "item", "items")}
                  />
                  {category.description ? <p className="mt-0.5 text-sm text-muted-foreground">{category.description}</p> : null}
                </div>
                <ul className={GRID}>
                  {category.items.map((item, ii) => (
                    <MenuCard
                      key={item.id}
                      item={item}
                      eager={ci === 0 && ii < 2}
                      tag={offer === null}
                      hidden={searching && !matches(item)}
                      onSelect={setSelected}
                      inOrder={orderCounts ? (orderCounts.get(item.id) ?? 0) : undefined}
                    />
                  ))}
                </ul>
              </section>
            )
          })}

          {counts && counts.total === 0 ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <p className="font-heading text-lg font-semibold">No dishes match</p>
              <p className="max-w-64 text-sm text-muted-foreground">Check the spelling or try a shorter word.</p>
              <button
                type="button"
                onClick={clearSearch}
                className="pressable inline-flex h-11 items-center rounded-full border bg-white px-5 text-sm font-semibold hover:bg-muted"
              >
                {diet ? "Clear search and filter" : "Clear search"}
              </button>
            </div>
          ) : null}

          <p className="mt-4 text-center text-xs text-muted-foreground">
            Prices in {allItems[0]?.item.currency ?? "PKR"}. Ask staff about allergens.
          </p>
        </div>
      )}

      <ItemSheet
        item={selected}
        onOpenChange={(open) => !open && setSelected(null)}
        showDiscountTag={offer === null}
        action={itemAction}
      />
    </>
  )
}

const CHIP =
  "inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-colors relative hit-target max-sm:min-h-8 max-sm:px-3.5 max-sm:text-[13px]"

/**
 * Sticky, horizontally scrolling category chips (32px on phones, 44px tap area). Phones swipe; from
 * 640px arrow buttons sit at an edge while there are more chips that way, over a fade. The bar
 * controller (category-bar-sync) sets data-scrolled / data-end on the nav; the arrows hide via
 * peer-data. A hairline shows only while the bar is stuck (a shadow, so the height never changes).
 */
function ChipRail({
  stickyRef,
  scrollerRef,
  hidden,
  sections,
  activeId,
}: {
  stickyRef: React.RefObject<HTMLDivElement | null>
  scrollerRef: React.RefObject<HTMLElement | null>
  hidden: boolean
  sections: { id: string; name: string }[]
  activeId?: string
}) {
  useEffect(() => {
    const sticky = stickyRef.current
    if (!sticky) return
    const update = () => {
      const top = parseFloat(getComputedStyle(sticky).top) || 0
      sticky.dataset.stuck = String(sticky.getBoundingClientRect().top <= top + 0.5 && window.scrollY > 0)
    }
    update()
    window.addEventListener("scroll", update, { passive: true })
    return () => window.removeEventListener("scroll", update)
  }, [stickyRef])

  function page(dir: 1 | -1) {
    const rail = scrollerRef.current
    if (!rail) return
    const rtl = getComputedStyle(rail).direction === "rtl" ? -1 : 1
    rail.scrollBy({ left: dir * rtl * rail.clientWidth * 0.7, behavior: smooth() })
  }

  const arrow =
    "absolute top-1/2 z-10 hidden size-9 -translate-y-1/2 place-items-center rounded-full border bg-white transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
  const fade = "pointer-events-none absolute inset-y-0 hidden w-16 from-background to-transparent sm:block"

  return (
    // Hidden (not unmounted) while searching, so the bar controller keeps its elements.
    <div
      ref={stickyRef}
      hidden={hidden}
      className="sticky top-[calc(3.5rem+1px+env(safe-area-inset-top))] z-20 -mx-5 bg-background transition-shadow data-[stuck=true]:shadow-[0_1px_0_0_var(--color-border)] sm:-mx-6"
    >
      <nav
        ref={scrollerRef}
        aria-label="Menu categories"
        className="peer flex min-h-14 items-center gap-2 no-scrollbar overflow-x-auto overscroll-x-contain px-5 max-sm:min-h-12 max-sm:gap-1.5 sm:px-6"
      >
        {sections.map((c) => {
          const current = activeId === c.id
          return (
            <a
              key={c.id}
              href={`#${sectionId(c.id)}`}
              data-chip={c.id}
              aria-current={current ? "location" : undefined}
              className={cn(
                CHIP,
                current ? "border-brand-lime bg-brand-lime text-brand-black" : "bg-white text-muted-foreground hover:text-foreground",
              )}
            >
              {c.name}
            </a>
          )
        })}
      </nav>
      <span aria-hidden className={cn(fade, "start-0 bg-gradient-to-r peer-data-[scrolled=false]:invisible rtl:bg-gradient-to-l")} />
      <button
        type="button"
        onClick={() => page(-1)}
        aria-label="Earlier categories"
        className={cn(arrow, "start-3 peer-data-[scrolled=false]:invisible sm:grid")}
      >
        <ChevronLeftIcon className="size-4 rtl:rotate-180" aria-hidden />
      </button>
      <span aria-hidden className={cn(fade, "end-0 bg-gradient-to-l peer-data-[end=true]:invisible rtl:bg-gradient-to-r")} />
      <button
        type="button"
        onClick={() => page(1)}
        aria-label="More categories"
        className={cn(arrow, "end-3 peer-data-[end=true]:invisible sm:grid")}
      >
        <ChevronRightIcon className="size-4 rtl:rotate-180" aria-hidden />
      </button>
    </div>
  )
}

function SectionHead({ title, count }: { title: string; count?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <h2 className="font-heading text-xl font-bold sm:text-base">{title}</h2>
      {count ? <span className="shrink-0 text-xs text-muted-foreground tabular-nums sm:text-sm">{count}</span> : null}
    </div>
  )
}

export function SoldOut({ className }: { className?: string }) {
  return (
    <span className={cn("rounded-full bg-brand-black px-2.5 py-0.5 text-xs font-semibold text-white", className)}>Sold out</span>
  )
}

function EmptyMenu() {
  return (
    <div className="safe-px flex flex-col items-center gap-3 py-16 text-center sm:px-6">
      <span className="grid size-12 place-items-center rounded-full bg-muted">
        <UtensilsIcon className="size-5" aria-hidden />
      </span>
      <p className="font-heading font-semibold">Menu coming soon</p>
      <p className="max-w-xs text-sm text-muted-foreground">Ask our team what&apos;s on today.</p>
    </div>
  )
}

/** "PKR 1,165" → ["PKR", "1,165"]. */
function splitMoney(label: string): [string, string] {
  const m = /^([A-Z]{3})[\s ]*(.*)$/.exec(label)
  return m ? [m[1], m[2]] : ["", label]
}

/**
 * Price as plain text (small muted currency code), the struck regular price after it, and, when
 * discounts differ per item, a lime "−20%" tag. Sold out: muted and struck through.
 */
export function Price({ item, tag }: { item: MenuItem; tag: boolean }) {
  const [currency, amount] = splitMoney(itemPriceLabel(item))
  const percent = percentOff(item)
  return (
    <span className="inline-flex shrink-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <span
        className={cn(
          "font-heading text-base font-bold whitespace-nowrap tabular-nums sm:text-sm",
          !item.isAvailable && "text-muted-foreground line-through",
        )}
      >
        <span className="text-[0.75rem] font-semibold tracking-wide text-muted-foreground">{currency}</span> {amount}
      </span>
      {percent ? (
        <>
          <span className="sr-only">, regular price </span>
          <s className="text-xs font-medium whitespace-nowrap text-muted-foreground tabular-nums">
            {splitMoney(formatMoney(item.regularPriceMinor!, item.currency))[1]}
          </s>
          {tag && item.isAvailable ? (
            <span className="rounded-full bg-brand-lime px-2 text-xs leading-5 font-semibold whitespace-nowrap text-brand-black tabular-nums">
              <span aria-hidden>−{percent}%</span>
              <span className="sr-only">, {percent}% off</span>
            </span>
          ) : null}
        </>
      ) : null}
    </span>
  )
}

const CARD =
  "flex h-full w-full flex-col overflow-hidden rounded-2xl border bg-white text-left transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:bg-muted/60"

/** Phones: Featured images sized for a 78%-wide card at 2.1:1 (128px tall). */
const FEATURED_WIDTHS = [320, 480, 640, 960]

/** Featured items as swipeable photo cards. With more than one: dots (follow the swipe) and, from 640px, ←/→. */
function FeaturedCarousel({
  items,
  categoryOf,
  tag,
  hidden,
  onSelect,
}: {
  items: MenuItem[]
  categoryOf: Map<string, string>
  tag: boolean
  hidden: boolean
  onSelect: (item: MenuItem) => void
}) {
  const trackRef = useRef<HTMLUListElement>(null)
  const [index, setIndex] = useState(0)
  const many = items.length > 1

  /** Distance between two cards (card + gap). */
  function step() {
    const track = trackRef.current
    const [a, b] = Array.from(track?.children ?? []) as HTMLElement[]
    return a && b ? b.offsetLeft - a.offsetLeft : (track?.clientWidth ?? 1)
  }

  function onScroll() {
    const track = trackRef.current
    if (!track) return
    // At the end the last card may not reach the start edge: treat it as current.
    const atEnd = track.scrollLeft >= track.scrollWidth - track.clientWidth - 2
    setIndex(atEnd ? items.length - 1 : Math.min(items.length - 1, Math.max(0, Math.round(track.scrollLeft / step()))))
  }

  return (
    <section aria-label="Featured" hidden={hidden} className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-heading text-xl font-bold sm:text-base">Featured</h2>
        {many ? (
          <div className="flex min-w-0 items-center gap-3">
            <span aria-hidden className="flex items-center gap-1.5 max-[374px]:hidden">
              {items.map((item, i) => (
                <span
                  key={item.id}
                  className={cn("h-1 rounded-full transition-all", i === index ? "w-6 bg-brand-black" : "w-3 bg-border")}
                />
              ))}
            </span>
            {/* Phones: swipe and the dots are the control. */}
            <div className="flex shrink-0 gap-2 max-sm:hidden">
              <button
                type="button"
                onClick={() => trackRef.current?.scrollBy({ left: -step(), behavior: smooth() })}
                disabled={index === 0}
                aria-label="Previous featured item"
                className="grid size-11 place-items-center rounded-full border bg-white transition-colors hover:bg-muted disabled:opacity-40"
              >
                <ChevronLeftIcon className="size-4" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => trackRef.current?.scrollBy({ left: step(), behavior: smooth() })}
                disabled={index === items.length - 1}
                aria-label="Next featured item"
                className="grid size-11 place-items-center rounded-full border bg-white transition-colors hover:bg-muted disabled:opacity-40"
              >
                <ChevronRightIcon className="size-4" aria-hidden />
              </button>
            </div>
          </div>
        ) : null}
      </div>
      <ul
        ref={trackRef}
        onScroll={many ? onScroll : undefined}
        className={cn(
          "flex gap-3",
          many &&
            "-mx-5 snap-x snap-mandatory scroll-px-5 no-scrollbar overflow-x-auto overscroll-x-contain px-5 sm:-mx-6 sm:scroll-px-6 sm:px-6",
        )}
      >
        {items.map((item, i) => (
          <li
            key={item.id}
            className={cn("snap-start", many ? "w-[78%] shrink-0 sm:w-[60%] lg:w-[calc(50%-0.375rem)]" : "w-full lg:w-[calc(50%-0.375rem)]")}
          >
            <button type="button" onClick={() => onSelect(item)} className={CARD}>
              <span className="relative block h-32 w-full shrink-0 bg-muted lg:h-48">
                {item.imageUrl ? (
                  <picture className="contents">
                    <source
                      media="(max-width:639px)"
                      sizes="calc((100vw - 2.5rem) * .78)"
                      srcSet={FEATURED_WIDTHS.map(
                        (w) => `${cldUrl(item.imageUrl!, { width: w, height: Math.round(w / 2.1) })} ${w}w`,
                      ).join(", ")}
                    />
                    <img
                      src={cldUrl(item.imageUrl, { width: 600, height: 320 })}
                      srcSet={`${cldUrl(item.imageUrl, { width: 600, height: 320 })} 1x, ${cldUrl(item.imageUrl, { width: 1200, height: 640 })} 2x`}
                      alt=""
                      loading={i < 2 ? "eager" : "lazy"}
                      fetchPriority={i === 0 ? "high" : undefined}
                      decoding="async"
                      className={cn("size-full object-cover", !item.isAvailable && "grayscale")}
                    />
                  </picture>
                ) : (
                  <span className="grid size-full place-items-center">
                    <UtensilsIcon className="size-6 text-muted-foreground/60" aria-hidden />
                  </span>
                )}
                {!item.isAvailable ? <SoldOut className="absolute top-2 left-2" /> : null}
              </span>
              <span className="flex flex-1 flex-col gap-2 p-3.5">
                <span className="min-w-0">
                  <span className="block truncate font-heading text-[1.0625rem] leading-snug font-semibold sm:text-base">
                    {item.name}
                  </span>
                  {item.description ? (
                    <span className="mt-1 line-clamp-1 text-[13px] text-muted-foreground sm:line-clamp-2">{item.description}</span>
                  ) : null}
                </span>
                <span className="mt-auto flex items-center justify-between gap-3 border-t pt-2.5">
                  <Price item={item} tag={tag} />
                  <span className="truncate text-xs text-muted-foreground">{categoryOf.get(item.id)}</span>
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

/**
 * Phones: one white grouped card per category, items as rows with inset separators.
 * From 640px: a grid of cards, 2 columns (3 from 768px). Same markup, restyled per breakpoint.
 */
const GRID =
  "overflow-hidden rounded-2xl border bg-white sm:grid sm:grid-cols-2 sm:gap-3 sm:overflow-visible sm:rounded-none sm:border-0 sm:bg-transparent md:grid-cols-3 lg:grid-cols-4"

/** Inset hairline between rows, starting at the text edge (phones only). */
const ROW_SEPARATOR =
  "relative not-first:before:absolute not-first:before:top-0 not-first:before:right-0 not-first:before:left-4 not-first:before:h-px not-first:before:bg-border sm:not-first:before:hidden"

const ITEM =
  "pressable flex min-h-24 w-full items-start gap-3 px-4 py-2.5 text-left transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring active:bg-muted/60 sm:h-full sm:min-h-0 sm:flex-col sm:items-stretch sm:gap-0 sm:overflow-hidden sm:rounded-2xl sm:border sm:bg-white sm:p-0 sm:focus-visible:outline-offset-2"

/** Serving, prep time and calories for the price line; only the ones that are set. `label` is
 *  read by screen readers before the text ("Serves 2", "Ready in 15 min"). */
type Meta = { key: string; icon: LucideIcon; label?: string; text: string }
function itemMeta(item: MenuItem): Meta[] {
  const serving = item.servingSize?.trim()
  const numeric = serving && /^\d+$/.test(serving)
  return [
    serving
      ? numeric
        ? { key: "serving", icon: UsersIcon, label: "Serves", text: serving }
        : { key: "serving", icon: UsersIcon, text: servingLabel(serving)! }
      : null,
    item.prepMinutes ? { key: "prep", icon: TimerIcon, label: "Ready in", text: `${item.prepMinutes} min` } : null,
    item.caloriesKcal !== null ? { key: "kcal", icon: FlameIcon, text: `${item.caloriesKcal.toLocaleString("en")} kcal` } : null,
  ].filter((m): m is Meta => m !== null)
}

/**
 * Phones: text left (17px name, 13px two-line description, plain price), 88px photo right; no
 * photo → no thumb, the text takes the full width. From 640px: photo on top. Memoised: a search
 * keystroke only re-renders the rows whose `hidden` changes.
 */
const MenuCard = memo(function MenuCard({
  item,
  eager = false,
  tag,
  hidden,
  onSelect,
  inOrder,
}: {
  item: MenuItem
  eager?: boolean
  tag: boolean
  hidden: boolean
  onSelect: (item: MenuItem) => void
  /** Table ordering only: this item's count in the order (0 shows a "+"). */
  inOrder?: number
}) {
  const meta = itemMeta(item)
  return (
    <li hidden={hidden} className={ROW_SEPARATOR}>
      <button type="button" onClick={() => onSelect(item)} className={ITEM}>
        {item.imageUrl ? (
          <span className="relative order-last block size-[88px] shrink-0 overflow-hidden rounded-xl bg-muted sm:order-none sm:aspect-[4/3] sm:size-auto sm:w-full sm:rounded-none">
            <picture className="contents">
              {/* Phones: 88px squares at 1x/2x/3x instead of 320x240+. */}
              <source
                media="(max-width:639px)"
                srcSet={[88, 176, 264].map((s, i) => `${cldUrl(item.imageUrl!, { width: s, height: s })} ${i + 1}x`).join(", ")}
              />
              <img
                src={cldUrl(item.imageUrl, { width: 320, height: 240 })}
                srcSet={`${cldUrl(item.imageUrl, { width: 320, height: 240 })} 1x, ${cldUrl(item.imageUrl, { width: 640, height: 480 })} 2x`}
                alt=""
                loading={eager ? "eager" : "lazy"}
                decoding="async"
                className={cn("size-full object-cover", !item.isAvailable && "grayscale sm:opacity-60")}
              />
            </picture>
            {!item.isAvailable ? <SoldOut className="absolute top-2 left-2 max-sm:hidden" /> : null}
          </span>
        ) : null}

        <span className="flex min-w-0 flex-1 flex-col gap-1 self-stretch sm:p-3">
          <span
            className={cn(
              "truncate font-heading text-[1.0625rem] leading-snug font-semibold sm:text-sm",
              !item.isAvailable && "sm:text-muted-foreground",
            )}
          >
            {item.name}
          </span>
          {item.description ? (
            <span className="line-clamp-2 text-[13px] leading-snug text-muted-foreground sm:line-clamp-2 sm:text-xs sm:leading-relaxed">
              {item.description}
            </span>
          ) : null}
          {/* One line: price, then serving / prep time / calories as small icon + text. Phones add
              "Sold out" here; wider cards show it on the photo. */}
          <span className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1">
            <Price item={item} tag={tag} />
            {!item.isAvailable ? <SoldOut className={item.imageUrl ? "sm:hidden" : undefined} /> : null}
            <TagPills tags={item.tags} className="contents" />
            {meta.map(({ key, icon: Icon, label, text }) => (
              <span key={key} className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground tabular-nums">
                <Icon className="size-3.5 shrink-0" aria-hidden />
                {label ? <span className="sr-only">{label} </span> : null}
                {text}
              </span>
            ))}
            {inOrder !== undefined && item.isAvailable ? (
              inOrder > 0 ? (
                <span className="ml-auto inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-brand-lime px-2 text-xs font-bold text-brand-black tabular-nums">
                  <span className="sr-only">In your order: </span>
                  {inOrder}
                </span>
              ) : (
                <span className="ml-auto grid size-7 place-items-center rounded-full bg-brand-black text-white" aria-hidden>
                  <PlusIcon className="size-4" />
                </span>
              )
            ) : null}
          </span>
        </span>
      </button>
    </li>
  )
})
