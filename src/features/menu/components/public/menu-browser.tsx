"use client"

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { ArrowLeftIcon, ChevronLeftIcon, ChevronRightIcon, SearchIcon, SearchXIcon, UtensilsIcon, XIcon } from "lucide-react"
import { cn } from "cn"
import { Input } from "@/components/ui/input"
import { cldUrl } from "@/lib/cloudinary-url"
import { itemMetaLine, itemPriceLabel } from "../../format"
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
  logoUrl,
}: {
  categories: MenuCategory[]
  restaurantName: string
  restaurantSlug: string
  logoUrl: string | null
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
      {/* One 52px bar: back, restaurant, search. The search icon IS the input (a 44px circle); it
          widens over the name while focused or holding text. CSS-driven (focus-within), so it works
          before hydration and text typed early is adopted (see the effect above). */}
      <header className="safe-px safe-pt sticky top-0 z-30 border-b border-border bg-background sm:px-6">
        <div className="relative flex h-[3.25rem] items-center gap-2">
          <Link
            href={`/b/${restaurantSlug}`}
            className="pressable grid size-11 shrink-0 place-items-center rounded-full border bg-white transition-colors hover:bg-muted"
            aria-label={`Back to ${restaurantName}`}
          >
            <ArrowLeftIcon className="size-5" aria-hidden />
          </Link>
          <div className="flex min-w-0 flex-1 items-center gap-2.5 pr-12">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- Cloudinary-sized logo
              <img
                src={cldUrl(logoUrl, { width: 64, height: 64 })}
                alt=""
                className="size-8 shrink-0 rounded-full bg-muted object-cover border"
              />
            ) : (
              <span
                aria-hidden
                className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-lime font-heading text-sm font-bold text-brand-black"
              >
                {restaurantName.trim().charAt(0).toUpperCase()}
              </span>
            )}
            <h1 className="truncate font-heading text-[1.0625rem] leading-tight font-bold sm:text-base">{restaurantName}</h1>
          </div>

          {hasItems ? (
            <div
              data-active={query ? "true" : undefined}
              className="group absolute top-1/2 right-0 h-11 w-11 -translate-y-1/2 transition-[width] duration-200 ease-(--ease-ios) focus-within:w-[calc(100%-3.25rem)] data-[active=true]:w-[calc(100%-3.25rem)] motion-reduce:transition-none"
            >
              <SearchIcon
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-foreground group-focus-within:text-muted-foreground group-data-[active=true]:text-muted-foreground"
                aria-hidden
              />
              <Input
                ref={searchRef}
                type="search"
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
                placeholder="Search the menu"
                aria-label="Search the menu"
                enterKeyHint="search"
                className="h-11 cursor-pointer rounded-full bg-white px-0 group-focus-within:pr-11 group-focus-within:pl-10 group-data-[active=true]:pr-11 group-data-[active=true]:pl-10 text-base placeholder:text-transparent group-focus-within:cursor-text group-focus-within:placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
              />
              {query ? (
                <button
                  type="button"
                  onClick={clearSearch}
                  className="absolute top-1/2 right-0.5 grid size-10 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:text-foreground"
                  aria-label="Clear search"
                >
                  <XIcon className="size-4" aria-hidden />
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </header>

      {!hasItems && categories.length === 0 ? (
        <EmptyMenu />
      ) : (
        <div className="safe-px flex flex-col gap-4 pt-4 pb-10 sm:px-6">
          {results === null ? (
            <p className="-mb-1 text-sm text-muted-foreground tabular-nums">
              Menu{hasItems ? ` · ${countLabel(allItems.length, "item", "items")}` : ""}
            </p>
          ) : null}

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
                // Only the chips stay pinned under the header (header 52px + chips 48px ≈ 100px).
                <div
                  role="group"
                  aria-label="Menu categories"
                  className="sticky top-[calc(3.25rem+1px+env(safe-area-inset-top))] z-20 -mx-4 flex min-h-12 items-center gap-2 no-scrollbar overflow-x-auto bg-background px-4 sm:-mx-6 sm:px-6"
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
          <div className="flex items-center gap-3">
            <span aria-hidden className="flex items-center gap-1.5">
              {items.map((item, i) => (
                <span
                  key={item.id}
                  className={cn("h-1 rounded-full transition-all", i === index ? "w-6 bg-brand-black" : "w-3 bg-border")}
                />
              ))}
            </span>
            <div className="flex gap-2">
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
          many && "-mx-4 snap-x snap-mandatory scroll-px-4 no-scrollbar overflow-x-auto px-4 sm:-mx-6 sm:scroll-px-6 sm:px-6",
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
  const meta = itemMetaLine(item)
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
          {meta ? <span className="text-xs text-muted-foreground">{meta}</span> : null}
          {/* Phones: plain bold price, "Sold out" as a text label beside it. */}
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 sm:hidden">
            <span
              className={cn(
                "font-heading text-[1.0625rem] font-bold tabular-nums",
                !item.isAvailable && "text-muted-foreground line-through",
              )}
            >
              {itemPriceLabel(item)}
            </span>
            {!item.isAvailable ? <SoldOut /> : null}
          </span>
          <span className="mt-auto hidden pt-2 sm:block">
            <PricePill item={item} />
          </span>
        </span>
      </button>
    </li>
  )
}
