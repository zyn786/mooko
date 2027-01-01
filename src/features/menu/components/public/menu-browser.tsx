"use client"

import { useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import Link from "next/link"
import {
  ArrowLeftIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  FlameIcon,
  HeartIcon,
  LeafIcon,
  QrCodeIcon,
  SearchIcon,
  SearchXIcon,
  SlidersHorizontalIcon,
  TimerIcon,
  UsersIcon,
  UtensilsIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react"
import { cn } from "cn"
import { cheerMascot } from "@/components/mascot/engine"
import { Input } from "@/components/ui/input"
import { cldUrl } from "@/lib/cloudinary-url"
import { formatMoney } from "@/lib/money"
import { dietaryOptions, matchesMenuFilter, searchWords } from "../../diet"
import { FEATURED_BADGE_LABELS } from "../../featured"
import { servingLabel } from "../../format"
import { dishFacts, isExtra, kindOf } from "../../dish-facts"
import { alsoLike, priceCap } from "../../guest-picks"
import type { MenuOrdering } from "../../ordering"
import type { MenuCategory, MenuItem } from "../../queries"
import { TAG_LABEL, type MenuTag } from "../../tags"
import { useFavourites } from "../../use-favourites"
import { useCategoryBarSync } from "../category-chip-bar"
import { ChiliIcon } from "../tag-pills"
import { BackToTop } from "./back-to-top"
import { flyDish } from "./fly-dish"
import { canHelpChoose, HelpChoose } from "./help-choose"
import { FavouriteButton, ItemBadges, percentOff, Price } from "./item-parts"
import { ItemSheet } from "./item-sheet"
import { AddButton, MiniCard, type QuickAdd } from "./mini-card"
import { PairingTip, usePairingTip } from "./pairing-tip"

const WRAP = "safe-px mx-auto w-full max-w-5xl md:px-8"

/** Accent- and case-insensitive matching ("cafe" finds "Café"). */
const fold = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()

/** Each category section has `id="menu-<category id>"` (chip anchors). */
const SECTION_PREFIX = "menu-"
const sectionId = (id: string) => `${SECTION_PREFIX}${id}`
const countLabel = (n: number) => `${n} ${n === 1 ? "dish" : "dishes"}`

function smooth(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
}

export function MenuBrowser({
  categories,
  restaurantName,
  restaurantSlug,
  place,
  ordering,
  scanHint = false,
  ai = false,
  notice,
}: {
  categories: MenuCategory[]
  restaurantName: string
  restaurantSlug: string
  /** Where this café is, after "Menu ·". */
  place: string | null
  /** V2 table orders. Without it the menu is only for reading. */
  ordering?: MenuOrdering
  /** V2 table orders: this café takes them, so tell guests who opened the plain menu how. */
  scanHint?: boolean
  /** V2: "Help me choose" takes the guest's own words. */
  ai?: boolean
  /** V2 table orders: the panel under the header ("Ordering for Table 4"). */
  notice?: ReactNode
}) {
  const [query, setQuery] = useState("")
  const [ownDish, setOwnDish] = useState<MenuItem | null>(null)
  const selected = ordering ? ordering.dish : ownDish
  const setSelected = ordering?.onDish ?? setOwnDish
  const [diet, setDiet] = useState<MenuTag[]>([])
  const [underCap, setUnderCap] = useState(false)
  const [onlyFavourites, setOnlyFavourites] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [favourites, toggleFavourite] = useFavourites(restaurantSlug)
  const deferred = useDeferredValue(query)
  const searchRef = useRef<HTMLInputElement>(null)
  const topRef = useRef<HTMLDivElement>(null)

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
  const allItems = useMemo(() => sections.flatMap((c) => c.items), [sections])
  // What can be suggested: every dish but water and add-ons, with what its words say about it.
  const dishes = useMemo(
    () =>
      sections.flatMap((c) => {
        const kind = kindOf(c.name, c.items.map((i) => i.name))
        return c.items.filter((i) => !isExtra(i.name, c.name)).map((i) => ({ ...i, ...dishFacts(i, c.name, kind) }))
      }),
    [sections],
  )
  const drinks = useMemo(() => new Set(dishes.filter((d) => d.kind === "drink").map((d) => d.categoryId)), [dishes])

  // "?dish=<id>" (cards on the restaurant page) opens that dish. The address is cleaned right away,
  // so a reload after closing the dish shows the plain menu.
  const openDish = useRef(setSelected)
  useEffect(() => {
    openDish.current = setSelected
  })
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const url = new URL(window.location.href)
      const id = url.searchParams.get("dish")
      if (!id) return
      url.searchParams.delete("dish")
      window.history.replaceState(window.history.state, "", url)
      const dish = allItems.find((i) => i.id === id)
      if (dish) openDish.current(dish)
    })
    return () => cancelAnimationFrame(frame)
  }, [allItems])

  const featured = useMemo(() => allItems.filter((i) => i.isFeatured && i.isAvailable), [allItems])
  // Search text per item: name, description, tags and category (folded once, not on every keystroke).
  const haystack = useMemo(
    () =>
      new Map(
        sections.flatMap((c) =>
          c.items.map((i) => [
            i.id,
            fold(`${i.name} ${i.description ?? ""} ${i.tags.map((t) => TAG_LABEL[t]).join(" ")} ${c.name}`),
          ]),
        ),
      ),
    [sections],
  )
  // One offer banner when every item has the same discount; otherwise a badge per discounted item.
  const offer = useMemo(() => {
    const first = allItems[0] ? percentOff(allItems[0]) : 0
    return first > 0 && allItems.every((i) => percentOff(i) === first) ? first : null
  }, [allItems])

  // Only filters that would find something on this menu.
  const dietOptions = useMemo(() => dietaryOptions(allItems), [allItems])
  const cap = useMemo(() => priceCap(allItems.map((i) => i.priceMinor)), [allItems])
  const drawerCount = diet.length + (underCap ? 1 : 0)

  const words = useMemo(() => searchWords(fold(deferred)), [deferred])
  const filtering = words.length > 0 || drawerCount > 0 || onlyFavourites
  const visible = useMemo(() => {
    if (!filtering) return null
    return new Set(
      allItems
        .filter(
          (i) =>
            matchesMenuFilter(i, haystack.get(i.id)!, words, diet) &&
            (!underCap || cap === null || i.priceMinor < cap) &&
            (!onlyFavourites || favourites.has(i.id)),
        )
        .map((i) => i.id),
    )
  }, [filtering, allItems, haystack, words, diet, underCap, cap, onlyFavourites, favourites])

  const hasItems = allItems.length > 0
  const shown = sections.map((c) => ({ ...c, count: visible ? c.items.filter((i) => visible.has(i.id)).length : c.items.length }))
  // Chips follow the page: tapping one scrolls to its section, scrolling moves the highlight.
  const { scrollerRef, stickyRef, activeId, refresh } = useCategoryBarSync(sections[0]?.id, hasItems, { sectionId })
  useEffect(refresh, [visible, refresh])
  const inView = shown.filter((c) => c.count > 0)
  const currentId = inView.some((c) => c.id === activeId) ? activeId : inView[0]?.id

  /** A changed filter shows its results from the start (only ever scrolls up). */
  function toResults() {
    const top = topRef.current ? window.scrollY + topRef.current.getBoundingClientRect().top : 0
    if (window.scrollY > top) window.scrollTo({ top, behavior: "instant" })
  }

  function reset() {
    setQuery("")
    setDiet([])
    setUnderCap(false)
    setOnlyFavourites(false)
    toResults()
  }

  // Nothing found: Mooko is puzzled too.
  const nothing = visible?.size === 0
  const noFavourites = onlyFavourites && !allItems.some((i) => favourites.has(i.id))
  useEffect(() => {
    if (nothing && !noFavourites) cheerMascot("unsure", "search")
  }, [nothing, noFavourites])

  // "Goes well with" is only said about a drink and food; on other menus it is "You might also like".
  const goesWith = (a: MenuItem, b: MenuItem) => drinks.has(a.categoryId) !== drinks.has(b.categoryId)
  const tip = usePairingTip((added, seen) =>
    ordering?.counts.size
      ? alsoLike(dishes, added, drinks, dishes.length).find((i) => goesWith(added, i) && !ordering.counts.has(i.id) && !seen.has(i.id))
      : undefined,
  )
  const quickAdd: QuickAdd = (item, from) => {
    if (!ordering?.add([item])) return
    flyDish(from, item.imageUrl)
    if (!from.closest("[role=dialog]")) tip.suggest(item)
  }
  const past = ordering ? ordering.past.flatMap((id) => allItems.find((i) => i.id === id && i.isAvailable) ?? []) : []
  const more = selected ? alsoLike(dishes, selected, drinks) : []

  return (
    <>
      {/* Scrolls away with the page; the toolbar below stays. */}
      <header className={cn(WRAP, "safe-pt")}>
        <div className="flex items-center gap-3 pt-3 pb-1">
          <Link
            href={`/b/${restaurantSlug}`}
            className="pressable grid size-11 shrink-0 place-items-center rounded-full border bg-white hover:bg-muted"
            aria-label={`Back to ${restaurantName}`}
          >
            <ArrowLeftIcon className="size-5" aria-hidden />
          </Link>
          <h1 className="min-w-0 flex-1">
            <span className="block truncate font-heading text-[1.375rem] leading-7 font-bold tracking-tight">{restaurantName}</span>
            <span className="sr-only"> · </span>
            <span className="block truncate text-[13px] leading-[1.1875rem] font-normal text-muted-foreground">
              Menu{place ? ` · ${place}` : ""}
            </span>
          </h1>
        </div>
      </header>
      {notice ? <div className={cn(WRAP, "pt-2 pb-1")}>{notice}</div> : null}
      {scanHint && hasItems ? (
        <div className={cn(WRAP, "pt-2 pb-1")}>
          <p className="flex items-center gap-3 rounded-2xl border bg-white px-4 py-3 text-[15px]">
            <QrCodeIcon className="size-5 shrink-0" aria-hidden />
            Scan the code on your table to order from here.
          </p>
        </div>
      ) : null}
      <div ref={topRef} />

      {!hasItems ? (
        <EmptyMenu />
      ) : (
        <>
          {/* Search, filters and categories stay in reach. ::before covers the notch area above it. */}
          <div
            ref={stickyRef}
            className="sticky top-[env(safe-area-inset-top)] z-30 border-b bg-background before:absolute before:inset-x-0 before:bottom-full before:h-[env(safe-area-inset-top)] before:bg-background"
          >
            <form
              role="search"
              className={cn(WRAP, "flex items-center gap-2 py-2")}
              onSubmit={(e) => {
                e.preventDefault()
                searchRef.current?.blur()
              }}
            >
              <div className="relative min-w-0 flex-1">
                <SearchIcon
                  className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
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
                    if (!query && e.target.value) toResults()
                    setQuery(e.target.value)
                  }}
                  onKeyDown={(e) => {
                    if (e.key !== "Escape") return
                    if (query) setQuery("")
                    else e.currentTarget.blur()
                  }}
                  placeholder="Search the menu"
                  aria-label="Search the menu"
                  className="h-11 rounded-full border-transparent bg-muted pr-12 pl-11 text-base focus-visible:bg-white [&::-webkit-search-cancel-button]:hidden"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("")
                      searchRef.current?.focus()
                    }}
                    className="pressable absolute top-0 right-0 grid size-11 place-items-center rounded-full text-muted-foreground hover:text-foreground"
                    aria-label="Clear search"
                  >
                    <XIcon className="size-4" aria-hidden />
                  </button>
                ) : null}
              </div>
              {dietOptions.length || cap !== null ? (
                <button
                  type="button"
                  aria-label={drawerCount ? `Filters, ${drawerCount} active` : "Filters"}
                  aria-expanded={showFilters}
                  aria-controls="menu-filters"
                  onClick={() => setShowFilters((v) => !v)}
                  className="pressable relative grid size-11 shrink-0 place-items-center rounded-full bg-muted hover:bg-border"
                >
                  <SlidersHorizontalIcon className="size-5" aria-hidden />
                  {drawerCount ? (
                    <span
                      aria-hidden
                      className="absolute -top-0.5 -right-0.5 grid size-5 place-items-center rounded-full bg-brand-lime text-xs font-semibold text-brand-black ring-2 ring-background"
                    >
                      {drawerCount}
                    </span>
                  ) : null}
                </button>
              ) : null}
            </form>

            <div
              id="menu-filters"
              role="group"
              aria-label="Filters"
              hidden={!showFilters}
              className={cn(WRAP, "no-scrollbar gap-2 overflow-x-auto overscroll-x-contain pb-2", showFilters && "flex")}
            >
              {dietOptions.map((t) => (
                <FilterChip
                  key={t}
                  on={diet.includes(t)}
                  onClick={() => {
                    setDiet((d) => (d.includes(t) ? d.filter((x) => x !== t) : [...d, t]))
                    toResults()
                  }}
                >
                  {t === "spicy" ? <ChiliIcon className="size-4" /> : <LeafIcon className="size-4" aria-hidden />}
                  {TAG_LABEL[t]}
                </FilterChip>
              ))}
              {cap !== null ? (
                <FilterChip
                  on={underCap}
                  onClick={() => {
                    setUnderCap((v) => !v)
                    toResults()
                  }}
                >
                  Under {formatMoney(cap, allItems[0]!.currency)}
                </FilterChip>
              ) : null}
            </div>

            <CategoryRail scrollerRef={scrollerRef} sections={shown} currentId={currentId}>
              <FilterChip
                on={onlyFavourites}
                onClick={() => {
                  setOnlyFavourites((v) => !v)
                  toResults()
                }}
              >
                <HeartIcon className={cn("size-4", onlyFavourites && "fill-current")} aria-hidden />
                Favourites
              </FilterChip>
            </CategoryRail>
          </div>

          <div className={cn(WRAP, "flex flex-col gap-8 pt-5 pb-8")}>
            <div className={cn("-mb-5 flex min-h-11 items-center justify-between gap-3", !visible?.size && "sr-only")}>
              <p role="status" className="text-[15px] font-semibold tabular-nums">
                {visible?.size ? countLabel(visible.size) : ""}
              </p>
              {visible?.size ? (
                <button type="button" onClick={reset} className="h-11 text-sm font-medium underline underline-offset-4">
                  Clear all
                </button>
              ) : null}
            </div>

            {offer !== null && !filtering ? (
              <p className="-mb-3 flex items-center gap-2.5 rounded-xl bg-brand-lime/25 px-3 py-2 text-sm text-brand-black">
                <span
                  aria-hidden
                  className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-black text-xs font-bold text-brand-lime"
                >
                  %
                </span>
                <span>
                  <b>{offer}% off every item</b> · already applied
                </span>
              </p>
            ) : null}

            {past.length && !filtering ? (
              <section aria-label="Order again">
                <h2 className="mb-3 font-heading text-[1.375rem] leading-7 font-bold tracking-tight">Order again</h2>
                <ul className="-mx-5 flex snap-x scroll-px-5 no-scrollbar gap-3 overflow-x-auto overscroll-x-contain px-5 md:-mx-8 md:scroll-px-8 md:px-8">
                  {past.map((item) => (
                    <MiniCard key={item.id} item={item} ordering={ordering} onAdd={quickAdd} onSelect={setSelected} />
                  ))}
                </ul>
              </section>
            ) : null}

            {featured.length ? <Featured items={featured} hidden={filtering} onSelect={setSelected} /> : null}

            {shown.map((category, ci) => (
              <section
                key={category.id}
                id={sectionId(category.id)}
                aria-label={category.name}
                hidden={category.count === 0}
                className="scroll-mt-[var(--category-offset,8rem)]"
              >
                <div className="mb-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 className="min-w-0 font-heading text-[1.375rem] leading-7 font-bold tracking-tight break-words">
                      {category.name}
                    </h2>
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{countLabel(category.count)}</span>
                  </div>
                  {category.description ? <p className="mt-0.5 text-sm text-muted-foreground">{category.description}</p> : null}
                </div>
                <ul className="grid gap-3 md:grid-cols-2">
                  {category.items.map((item, ii) => (
                    <MenuCard
                      key={item.id}
                      item={item}
                      eager={ci === 0 && ii < 2}
                      discount={offer === null}
                      hidden={visible !== null && !visible.has(item.id)}
                      favourite={favourites.has(item.id)}
                      onToggleFavourite={toggleFavourite}
                      onSelect={setSelected}
                      ordering={ordering}
                      onAdd={quickAdd}
                    />
                  ))}
                </ul>
              </section>
            ))}

            {nothing ? <NoResults noFavourites={noFavourites} onReset={reset} /> : null}

            <p className="text-center text-xs text-muted-foreground">
              Prices in {allItems[0]!.currency}. Ask staff about allergens.
            </p>
          </div>

          {/* Bottom bar: help, then the order; without an order, the way back up. */}
          <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {/* Dishes fade out under the buttons instead of running into them. */}
            <div aria-hidden className="absolute inset-x-0 bottom-0 h-28 bg-linear-to-t from-background via-background/80 via-50% to-transparent" />
            <div className={cn(WRAP, "relative flex items-center gap-2")}>
              {canHelpChoose(dishes) ? (
                <HelpChoose
                  categories={sections}
                  dishes={dishes}
                  favourites={favourites}
                  aiSlug={ai ? restaurantSlug : null}
                  ordering={ordering}
                  onAdd={quickAdd}
                  onSelect={setSelected}
                  onOpen={tip.hide}
                  compact={!!ordering?.button}
                  tip={
                    tip.tip ? (
                      <PairingTip
                        item={tip.tip}
                        onAdd={(from) => {
                          const item = tip.tip!
                          if (ordering?.add([item])) flyDish(from, item.imageUrl)
                          tip.hide()
                        }}
                        onClose={() => {
                          tip.hide()
                          document.querySelector<HTMLElement>("[data-help]")?.focus({ preventScroll: true })
                        }}
                        onHold={tip.hold}
                        onLeave={tip.hideLater}
                      />
                    ) : null
                  }
                />
              ) : null}
              {ordering?.button ?? <BackToTop />}
            </div>
          </div>
        </>
      )}

      <ItemSheet
        item={selected}
        onOpenChange={(open) => !open && setSelected(null)}
        showDiscountTag={offer === null}
        ordering={ordering}
        onAdd={quickAdd}
        scanHint={scanHint}
        favourite={selected !== null && favourites.has(selected.id)}
        onToggleFavourite={toggleFavourite}
        more={{
          title: !selected?.isAvailable ? "Try instead" : more.every((i) => goesWith(selected, i)) ? "Goes well with" : "You might also like",
          items: more,
        }}
        onSelect={setSelected}
      />
    </>
  )
}

/** 40px tall with a 44px touch area. */
const CHIP =
  "pressable relative hit-target inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-[13px] font-medium whitespace-nowrap"

function FilterChip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(CHIP, on ? "border-brand-lime bg-brand-lime text-brand-black" : "bg-white hover:bg-muted")}
    >
      {children}
    </button>
  )
}

/**
 * Horizontally scrolling chips: `children` (Favourites), then the categories. Phones swipe; from
 * 640px arrow buttons sit at an edge while there are more chips that way, over a fade. The bar
 * controller (category-bar-sync) sets data-scrolled / data-end on the nav; the arrows hide via
 * peer-data.
 */
function CategoryRail({
  scrollerRef,
  sections,
  currentId,
  children,
}: {
  scrollerRef: React.RefObject<HTMLElement | null>
  sections: { id: string; name: string; count: number }[]
  currentId?: string
  children: ReactNode
}) {
  function page(dir: 1 | -1) {
    const rail = scrollerRef.current
    if (!rail) return
    const rtl = getComputedStyle(rail).direction === "rtl" ? -1 : 1
    rail.scrollBy({ left: dir * rtl * rail.clientWidth * 0.7, behavior: smooth() })
  }

  const arrow =
    "absolute top-[calc(50%-4px)] z-10 hidden size-9 -translate-y-1/2 place-items-center rounded-full border bg-white transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
  const fade = "pointer-events-none absolute inset-y-0 hidden w-16 from-background to-transparent sm:block"

  return (
    <div className="relative mx-auto max-w-5xl">
      <nav
        ref={scrollerRef}
        aria-label="Menu categories"
        className={cn("peer", WRAP, "flex no-scrollbar items-center gap-2 overflow-x-auto overscroll-x-contain pt-0.5 pb-2")}
      >
        {children}
        {sections.length > 1 ? (
          <>
            <span className="h-5 w-px shrink-0 bg-input" aria-hidden />
            {sections.map((c) => (
              <a
                key={c.id}
                href={`#${sectionId(c.id)}`}
                data-chip={c.id}
                hidden={c.count === 0}
                aria-current={currentId === c.id ? "location" : undefined}
                className={cn(CHIP, currentId === c.id ? "border-brand-black bg-brand-black text-white" : "bg-white hover:bg-muted")}
              >
                {c.name}
              </a>
            ))}
          </>
        ) : null}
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

function EmptyMenu() {
  return (
    <div className="safe-px flex flex-col items-center gap-3 py-16 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-muted">
        <UtensilsIcon className="size-5" aria-hidden />
      </span>
      <p className="font-heading font-semibold">Menu coming soon</p>
      <p className="max-w-xs text-sm text-muted-foreground">Ask our team what&apos;s on today.</p>
    </div>
  )
}

function NoResults({ noFavourites, onReset }: { noFavourites: boolean; onReset: () => void }) {
  const Icon = noFavourites ? HeartIcon : SearchXIcon
  return (
    <div role="status" className="mx-auto flex max-w-xs flex-col items-center gap-3 py-12 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-muted text-muted-foreground">
        <Icon className="size-5" aria-hidden />
      </span>
      <p className="font-heading text-lg font-semibold">{noFavourites ? "No favourites yet" : "No dishes match"}</p>
      <p className="text-[15px] text-muted-foreground">
        {noFavourites ? "Tap the heart on any dish to save it on this phone." : "Try another word or remove a filter."}
      </p>
      <button
        type="button"
        onClick={onReset}
        className="pressable inline-flex h-12 items-center rounded-full bg-brand-lime px-6 text-[15px] font-semibold text-brand-black"
      >
        Show full menu
      </button>
    </div>
  )
}

/** Featured items as swipeable 256px photo cards; from 640px also ←/→ while there is more that way. */
function Featured({ items, hidden, onSelect }: { items: MenuItem[]; hidden: boolean; onSelect: (item: MenuItem) => void }) {
  const trackRef = useRef<HTMLUListElement>(null)
  const [edge, setEdge] = useState({ start: true, end: false })

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    const update = () =>
      setEdge({ start: track.scrollLeft <= 2, end: track.scrollLeft >= track.scrollWidth - track.clientWidth - 2 })
    const ro = new ResizeObserver(update)
    ro.observe(track)
    track.addEventListener("scroll", update, { passive: true })
    return () => {
      ro.disconnect()
      track.removeEventListener("scroll", update)
    }
  }, [])

  const move = (dir: 1 | -1) => trackRef.current?.scrollBy({ left: dir * 268, behavior: smooth() })
  const arrow = "pressable grid size-11 place-items-center rounded-full border bg-white hover:bg-muted disabled:opacity-40"

  return (
    <section aria-label="Featured" hidden={hidden}>
      <div className="mb-3 flex min-h-7 items-center justify-between gap-3">
        <h2 className="font-heading text-[1.375rem] leading-7 font-bold tracking-tight">Featured</h2>
        {edge.start && edge.end ? null : (
          <div className="flex shrink-0 gap-2 max-sm:hidden">
            <button type="button" className={arrow} disabled={edge.start} onClick={() => move(-1)} aria-label="Previous featured item">
              <ChevronLeftIcon className="size-4" aria-hidden />
            </button>
            <button type="button" className={arrow} disabled={edge.end} onClick={() => move(1)} aria-label="Next featured item">
              <ChevronRightIcon className="size-4" aria-hidden />
            </button>
          </div>
        )}
      </div>
      <ul
        ref={trackRef}
        className="-mx-5 flex snap-x scroll-px-5 no-scrollbar gap-3 overflow-x-auto overscroll-x-contain px-5 md:-mx-8 md:scroll-px-8 md:px-8"
      >
        {items.map((item, i) => (
          <li key={item.id} className="w-64 shrink-0 snap-start">
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => onSelect(item)}
              className="pressable flex h-full w-full flex-col overflow-hidden rounded-2xl border bg-white text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <span className="relative block h-36 w-full shrink-0 bg-muted">
                {item.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- Cloudinary-sized image
                  <img
                    src={cldUrl(item.imageUrl, { width: 256, height: 144 })}
                    srcSet={[1, 2, 3].map((d) => `${cldUrl(item.imageUrl!, { width: 256 * d, height: 144 * d })} ${d}x`).join(", ")}
                    alt=""
                    width={256}
                    height={144}
                    loading={i < 2 ? "eager" : "lazy"}
                    fetchPriority={i === 0 ? "high" : undefined}
                    decoding="async"
                    className="size-full object-cover"
                  />
                ) : (
                  <span className="grid size-full place-items-center">
                    <UtensilsIcon className="size-6 text-muted-foreground/60" aria-hidden />
                  </span>
                )}
                {item.featuredBadge ? (
                  <span
                    className={cn(
                      "absolute top-2.5 left-2.5 rounded-full px-2 py-0.5 text-xs font-medium",
                      item.featuredBadge === "popular" ? "bg-brand-black text-white" : "bg-brand-lime text-brand-black",
                    )}
                  >
                    {FEATURED_BADGE_LABELS[item.featuredBadge]}
                  </span>
                ) : null}
              </span>
              <span className="flex items-center justify-between gap-2 p-3">
                <span className="min-w-0 truncate font-heading font-semibold">{item.name}</span>
                <span className="shrink-0 text-[13px] font-medium tabular-nums">{formatMoney(item.priceMinor, item.currency)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Serving, prep time and calories; only the ones that are set. `label` is read by screen readers
 *  before the text ("Serves 2", "Ready in 15 min"). */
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
 * One dish: badges, name, two lines of description and the price left; right a 112px photo with the
 * heart and, for table orders, a lime + on its corners (no photo: the same two in a column). The name's
 * button stretches over the card, so the whole card opens the dish; heart and + sit above it.
 */
function MenuCard({
  item,
  eager,
  discount,
  hidden,
  favourite,
  onToggleFavourite,
  onSelect,
  ordering,
  onAdd,
}: {
  item: MenuItem
  eager: boolean
  discount: boolean
  hidden: boolean
  favourite: boolean
  onToggleFavourite: (id: string) => void
  onSelect: (item: MenuItem) => void
  ordering: MenuOrdering | undefined
  onAdd: QuickAdd
}) {
  const meta = itemMeta(item)
  return (
    <li
      hidden={hidden}
      data-dish={item.id}
      className={cn(
        "relative flex gap-3.5 rounded-2xl border p-3.5 transition-colors hover:border-input",
        item.isAvailable ? "bg-white" : "bg-muted text-muted-foreground",
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <ItemBadges item={item} discount={discount} />
        <h3 className="font-heading leading-snug font-semibold text-pretty">
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => onSelect(item)}
            className="max-w-full text-left break-words outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring"
          >
            {item.name}
          </button>
        </h3>
        {item.description ? (
          <p className="line-clamp-2 text-[13px] leading-[1.1875rem] text-muted-foreground">{item.description}</p>
        ) : null}
        {/* Price, then serving / prep time / calories as small icon + text. */}
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1">
          <Price item={item} />
          {meta.map(({ key, icon: Icon, label, text }) => (
            <span key={key} className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground tabular-nums">
              <Icon className="size-3.5 shrink-0" aria-hidden />
              {label ? <span className="sr-only">{label} </span> : null}
              {text}
            </span>
          ))}
        </div>
      </div>
      {item.imageUrl ? (
        <div className="relative size-28 shrink-0 self-center max-[359px]:size-24">
          {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary-sized image */}
          <img
            src={cldUrl(item.imageUrl, { width: 112, height: 112 })}
            srcSet={[1, 2, 3].map((d) => `${cldUrl(item.imageUrl!, { width: 112 * d, height: 112 * d })} ${d}x`).join(", ")}
            alt=""
            width={112}
            height={112}
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            className={cn("size-full rounded-xl bg-muted object-cover", !item.isAvailable && "opacity-60 grayscale")}
          />
          <FavouriteButton item={item} on={favourite} onToggle={onToggleFavourite} className="absolute top-0 right-0 z-10 text-foreground" />
          <AddButton item={item} ordering={ordering} onAdd={onAdd} className="absolute right-0 bottom-0" />
        </div>
      ) : (
        <div className="relative z-10 -my-1 flex shrink-0 flex-col justify-between">
          <FavouriteButton item={item} on={favourite} onToggle={onToggleFavourite} className="text-foreground" />
          <AddButton item={item} ordering={ordering} onAdd={onAdd} />
        </div>
      )}
    </li>
  )
}
