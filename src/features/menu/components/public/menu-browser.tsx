"use client"

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import {
  ArrowLeftIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  FlameIcon,
  SearchIcon,
  SearchXIcon,
  TimerIcon,
  UsersIcon,
  UtensilsIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react"
import { cn } from "cn"
import { Input } from "@/components/ui/input"
import { cldUrl } from "@/lib/cloudinary-url"
import { servingLabel } from "../../format"
import type { MenuCategory, MenuItem } from "../../queries"
import { PricePill } from "../price-pill"
import { ItemSheet } from "./item-sheet"

/** Accent- and case-insensitive matching ("cafe" finds "Café"). */
const fold = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()

const ALL = "all"
const countLabel = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export function MenuBrowser({
  categories,
  restaurantName,
  restaurantSlug,
}: {
  categories: MenuCategory[]
  restaurantName: string
  restaurantSlug: string
}) {
  const [query, setQuery] = useState("")
  const [active, setActive] = useState<string>(ALL)
  const [selected, setSelected] = useState<MenuItem | null>(null)
  const deferred = useDeferredValue(query)
  const searchRef = useRef<HTMLInputElement>(null)

  // A guest can type before the page is interactive (slow phones, Safari). React keeps the
  // server value ("") and would ignore that text, so adopt it once hydrated.
  useEffect(() => {
    const typed = searchRef.current?.value
    if (typed) setQuery(typed)
  }, [])

  const allItems = useMemo(() => categories.flatMap((c) => c.items.map((item) => ({ item, category: c.name }))), [categories])
  const featured = useMemo(() => allItems.filter((x) => x.item.isFeatured).map((x) => x.item), [allItems])
  const categoryOf = useMemo(() => new Map(allItems.map((x) => [x.item.id, x.category])), [allItems])
  const results = useMemo(() => {
    const q = fold(deferred.trim())
    if (!q) return null
    return allItems.filter(({ item, category }) => fold(`${item.name} ${item.description ?? ""} ${category}`).includes(q))
  }, [allItems, deferred])

  const shown = active === ALL ? categories : categories.filter((c) => c.id === active)
  const hasItems = allItems.length > 0

  function clearSearch() {
    setQuery("")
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
              onClick={() => searchRef.current?.focus()}
              className="menu-bar-search pressable grid size-11 place-items-center rounded-full hover:bg-muted"
            >
              <SearchIcon className="size-5" aria-hidden />
            </button>
          ) : (
            <span aria-hidden />
          )}
        </div>
      </header>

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
                if (!query && e.target.value) window.scrollTo({ top: 0 })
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
                className="absolute top-1/2 right-1 grid size-10 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Clear search"
              >
                <XIcon className="size-4" aria-hidden />
              </button>
            ) : null}
          </div>
        </form>
      ) : null}
      {!hasItems && categories.length === 0 ? (
        <EmptyMenu />
      ) : (
        <div className="safe-px flex flex-col gap-4 pb-10 sm:px-6">
          {results !== null ? (
            <section aria-label="Search results" aria-live="polite" className="flex flex-col gap-3">
              {results.length === 0 ? (
                <div className="flex flex-col items-center gap-2 rounded-2xl border bg-white px-6 py-10 text-center">
                  <SearchXIcon className="size-7 text-muted-foreground" aria-hidden />
                  <p className="font-heading font-semibold">No matches for &ldquo;{deferred.trim()}&rdquo;</p>
                  <p className="text-sm text-muted-foreground">Try another word, or clear the search.</p>
                </div>
              ) : (
                <>
                  <SectionHead title="Results" count={countLabel(results.length, "result", "results")} />
                  <ul className={GRID}>
                    {results.map(({ item, category }) => (
                      <MenuCard key={item.id} item={item} label={category} onSelect={setSelected} />
                    ))}
                  </ul>
                </>
              )}
            </section>
          ) : (
            <>
              {categories.length > 1 ? (
                <div
                  role="group"
                  aria-label="Menu categories"
                  className="sticky top-[calc(3.5rem+1px+env(safe-area-inset-top))] z-20 -mx-5 flex min-h-14 items-center gap-2 no-scrollbar overflow-x-auto bg-background px-5 sm:-mx-6 sm:px-6"
                >
                  {[{ id: ALL, name: "All" }, ...categories].map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      aria-pressed={active === c.id}
                      onClick={() => setActive(c.id)}
                      className={cn(
                        "min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-colors",
                        active === c.id
                          ? "border-brand-lime bg-brand-lime text-brand-black"
                          : "bg-white text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              ) : null}
              {active === ALL && featured.length ? (
                <FeaturedCarousel items={featured} categoryOf={categoryOf} onSelect={setSelected} />
              ) : null}

              {shown.map((category, ci) => (
                <section key={category.id} aria-label={category.name} className="flex flex-col gap-3 pt-2">
                  <div>
                    <SectionHead
                      title={category.name}
                      count={category.items.length ? countLabel(category.items.length, "item", "items") : undefined}
                    />
                    {category.description ? <p className="mt-0.5 text-sm text-muted-foreground">{category.description}</p> : null}
                  </div>
                  {category.items.length ? (
                    <ul className={GRID}>
                      {category.items.map((item, ii) => (
                        <MenuCard key={item.id} item={item} eager={ci === 0 && ii < 4} onSelect={setSelected} />
                      ))}
                    </ul>
                  ) : (
                    <p className="rounded-2xl border bg-white p-4 text-sm text-muted-foreground">
                      Nothing in this category yet. Ask our team what&apos;s available.
                    </p>
                  )}
                </section>
              ))}

              <p className="mt-4 text-center text-xs text-muted-foreground">
                Prices in {allItems[0]?.item.currency ?? "PKR"}. Ask staff about allergens.
              </p>
            </>
          )}
        </div>
      )}

      <ItemSheet item={selected} onOpenChange={(open) => !open && setSelected(null)} />
    </>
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

function SoldOut({ className }: { className?: string }) {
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

const CARD =
  "flex h-full w-full flex-col overflow-hidden rounded-2xl border bg-white text-left transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:bg-muted/60"

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

/** Featured items as swipeable photo cards. With more than one: dots (visual only) and ←/→ buttons. */
function FeaturedCarousel({
  items,
  categoryOf,
  onSelect,
}: {
  items: MenuItem[]
  categoryOf: Map<string, string>
  onSelect: (item: MenuItem) => void
}) {
  const trackRef = useRef<HTMLUListElement>(null)
  const [index, setIndex] = useState(0)
  const many = items.length > 1

  function onScroll() {
    const track = trackRef.current
    const first = track?.children[0] as HTMLElement | undefined
    if (!track || !first) return
    const step = first.offsetWidth + 12 // card + gap-3
    // At the end the last card may not reach the start edge: treat it as current.
    const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2
    setIndex(atEnd ? items.length - 1 : Math.round(track.scrollLeft / step))
  }

  function go(to: number) {
    const track = trackRef.current
    const card = track?.children[Math.max(0, Math.min(to, items.length - 1))] as HTMLElement | undefined
    if (!track || !card) return
    track.scrollTo({ left: card.offsetLeft - track.offsetLeft, behavior: reducedMotion() ? "auto" : "smooth" })
  }

  return (
    <section aria-label="Featured" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-heading text-xl font-bold sm:text-base">Featured</h2>
        {many ? (
          <div className="flex min-w-0 items-center gap-3">
            {/* Dots are decoration: dropped on the narrowest phones so the arrows always fit. */}
            <span aria-hidden className="flex items-center gap-1.5 max-[374px]:hidden">
              {items.map((item, i) => (
                <span
                  key={item.id}
                  className={cn("h-1 rounded-full transition-all", i === index ? "w-6 bg-brand-black" : "w-3 bg-border")}
                />
              ))}
            </span>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() => go(index - 1)}
                disabled={index === 0}
                aria-label="Previous featured item"
                className="grid size-11 place-items-center rounded-full border bg-white transition-colors hover:bg-muted disabled:opacity-40"
              >
                <ChevronLeftIcon className="size-4" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => go(index + 1)}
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
          many && "-mx-5 snap-x snap-mandatory scroll-px-5 no-scrollbar overflow-x-auto px-5 sm:-mx-6 sm:scroll-px-6 sm:px-6",
        )}
      >
        {items.map((item, i) => (
          <li key={item.id} className={cn("snap-start", many ? "w-[84%] shrink-0 sm:w-[60%]" : "w-full")}>
            <button type="button" onClick={() => onSelect(item)} className={CARD}>
              <span className="relative block h-40 w-full shrink-0 bg-muted">
                {item.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- Cloudinary resizes and picks the format
                  <img
                    src={cldUrl(item.imageUrl, { width: 600, height: 320 })}
                    srcSet={`${cldUrl(item.imageUrl, { width: 600, height: 320 })} 1x, ${cldUrl(item.imageUrl, { width: 1200, height: 640 })} 2x`}
                    alt=""
                    loading={i === 0 ? "eager" : "lazy"}
                    decoding="async"
                    className={cn("size-full object-cover", !item.isAvailable && "grayscale")}
                  />
                ) : (
                  <span className="grid size-full place-items-center">
                    <UtensilsIcon className="size-6 text-muted-foreground/60" aria-hidden />
                  </span>
                )}
                {!item.isAvailable ? <SoldOut className="absolute top-2 left-2" /> : null}
              </span>
              <span className="flex flex-1 flex-col gap-3 p-4">
                <span className="min-w-0">
                  <span className="block font-heading text-[1.0625rem] leading-snug font-semibold break-words sm:text-base">
                    {item.name}
                  </span>
                  {item.description ? (
                    <span className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.description}</span>
                  ) : null}
                </span>
                <span className="mt-auto flex items-center justify-between gap-3 border-t pt-3">
                  <PricePill item={item} />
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
  "overflow-hidden rounded-2xl border bg-white sm:grid sm:grid-cols-2 sm:gap-3 sm:overflow-visible sm:rounded-none sm:border-0 sm:bg-transparent md:grid-cols-3"

/** Inset hairline between rows, starting at the text edge (phones only). */
const ROW_SEPARATOR =
  "relative not-first:before:absolute not-first:before:top-0 not-first:before:right-0 not-first:before:left-4 not-first:before:h-px not-first:before:bg-border sm:not-first:before:hidden"

const ITEM =
  "pressable flex min-h-24 w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring active:bg-muted/60 sm:h-full sm:min-h-0 sm:flex-col sm:items-stretch sm:gap-0 sm:overflow-hidden sm:rounded-2xl sm:border sm:bg-white sm:p-0 sm:focus-visible:outline-offset-2"

/**
 * Phones: text left (17px name, 15px description, 17px price), 88px photo right; no photo → no
 * thumb, the text takes the full width. From 640px: photo (or a plain tile) on top, price pill.
 */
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

function MenuCard({
  item,
  label,
  eager = false,
  onSelect,
}: {
  item: MenuItem
  label?: string
  eager?: boolean
  onSelect: (item: MenuItem) => void
}) {
  const meta = itemMeta(item)
  return (
    <li className={ROW_SEPARATOR}>
      <button type="button" onClick={() => onSelect(item)} className={ITEM}>
        {item.imageUrl ? (
          <span className="relative order-last block size-[88px] shrink-0 overflow-hidden rounded-xl bg-muted sm:order-none sm:aspect-[4/3] sm:size-auto sm:w-full sm:rounded-none">
            {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary resizes and picks the format */}
            <img
              src={cldUrl(item.imageUrl, { width: 320, height: 240 })}
              srcSet={`${cldUrl(item.imageUrl, { width: 320, height: 240 })} 1x, ${cldUrl(item.imageUrl, { width: 640, height: 480 })} 2x`}
              alt=""
              loading={eager ? "eager" : "lazy"}
              decoding="async"
              className={cn("size-full object-cover", !item.isAvailable && "grayscale sm:opacity-60")}
            />
            {!item.isAvailable ? <SoldOut className="absolute top-2 left-2 max-sm:hidden" /> : null}
          </span>
        ) : (
          <span className="relative hidden aspect-[4/3] w-full shrink-0 place-items-center bg-muted sm:grid">
            <UtensilsIcon className="size-6 text-muted-foreground/50" aria-hidden />
            {!item.isAvailable ? <SoldOut className="absolute top-2 left-2" /> : null}
          </span>
        )}
        <span className="flex min-w-0 flex-1 flex-col gap-1 self-stretch sm:p-3">
          {label ? <span className="truncate text-xs text-muted-foreground">{label}</span> : null}
          <span
            className={cn(
              "line-clamp-2 font-heading text-[1.0625rem] leading-snug font-semibold break-words sm:text-sm",
              !item.isAvailable && "sm:text-muted-foreground",
            )}
          >
            {item.name}
          </span>
          {item.description ? (
            <span className="line-clamp-2 text-sm leading-snug text-muted-foreground sm:text-xs sm:leading-relaxed">
              {item.description}
            </span>
          ) : null}
          {/* One line: price pill (black, lime text; grey and struck through when sold out), then
              serving / prep time / calories as small icon + text. Phones add "Sold out" here;
              wider cards show it on the photo. */}
          <span className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-2">
            <PricePill item={item} className="max-sm:px-3 max-sm:py-1" />
            {!item.isAvailable ? <SoldOut className="sm:hidden" /> : null}
            {meta.map(({ key, icon: Icon, label, text }) => (
              <span key={key} className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground tabular-nums">
                <Icon className="size-3.5 shrink-0" aria-hidden />
                {label ? <span className="sr-only">{label} </span> : null}
                {text}
              </span>
            ))}
          </span>
        </span>
      </button>
    </li>
  )
}
