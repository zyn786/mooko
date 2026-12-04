"use client"

import { useDeferredValue, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { ArrowLeftIcon, SearchIcon, SearchXIcon, UtensilsIcon, XIcon } from "lucide-react"
import { cn } from "cn"
import { Input } from "@/components/ui/input"
import { cldUrl } from "@/lib/cloudinary-url"
import { formatMoney } from "@/lib/money"
import type { MenuCategory, MenuItem } from "../../queries"
import { CategoryNav } from "../category-nav"
import { ItemSheet } from "./item-sheet"

/** Accent- and case-insensitive matching ("cafe" finds "Café"). */
const fold = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()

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
  const [searching, setSearching] = useState(false)
  const [selected, setSelected] = useState<MenuItem | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const deferred = useDeferredValue(query)

  const allItems = useMemo(() => categories.flatMap((c) => c.items.map((item) => ({ item, category: c.name }))), [categories])
  const featured = useMemo(() => allItems.filter((x) => x.item.isFeatured).map((x) => x.item), [allItems])
  const results = useMemo(() => {
    const q = fold(deferred.trim())
    if (!q) return null
    return allItems.filter(({ item, category }) => fold(`${item.name} ${item.description ?? ""} ${category}`).includes(q))
  }, [allItems, deferred])

  const hasItems = allItems.length > 0

  function openSearch() {
    setSearching(true)
    // preventScroll: the header is sticky, so focusing must never scroll the page.
    requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }))
  }
  function closeSearch() {
    setSearching(false)
    setQuery("")
  }

  return (
    <>
      <header className="safe-px safe-pt sticky top-0 z-30 flex min-h-16 items-center gap-2 border-b border-black/5 bg-background/90 backdrop-blur-xl sm:px-6">
        <Link
          href={`/b/${restaurantSlug}`}
          className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full hover:bg-muted"
          aria-label={`Back to ${restaurantName}`}
        >
          <ArrowLeftIcon className="size-5" aria-hidden />
        </Link>
        {searching ? (
          <div className="relative min-w-0 flex-1">
            <SearchIcon
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") closeSearch()
              }}
              placeholder="Search the menu"
              aria-label="Search the menu"
              enterKeyHint="search"
              className="h-11 rounded-full bg-white pl-8"
            />
          </div>
        ) : (
          <div className="flex min-w-0 flex-1 items-center gap-3">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- Cloudinary-sized logo
              <img src={cldUrl(logoUrl, { width: 72, height: 72 })} alt="" className="size-9 shrink-0 rounded-xl object-cover" />
            ) : null}
            <div className="min-w-0">
              <p className="truncate font-heading text-base leading-tight font-bold">{restaurantName}</p>
              <h1 className="text-xs font-medium text-muted-foreground">Menu</h1>
            </div>
          </div>
        )}
        {hasItems ? (
          <button
            type="button"
            onClick={searching ? closeSearch : openSearch}
            className="grid size-11 shrink-0 place-items-center rounded-full"
            aria-label={searching ? "Close search" : "Search the menu"}
          >
            <span className="grid size-9 place-items-center rounded-full bg-muted text-muted-foreground hover:text-foreground">
              {searching ? <XIcon className="size-4" aria-hidden /> : <SearchIcon className="size-4" aria-hidden />}
            </span>
          </button>
        ) : null}
      </header>

      {!hasItems && categories.length === 0 ? (
        <EmptyMenu />
      ) : results !== null ? (
        <section aria-label="Search results" className="safe-px pt-2 pb-12 sm:px-6" aria-live="polite">
          {results.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <SearchXIcon className="size-8 text-muted-foreground" aria-hidden />
              <p className="font-heading font-semibold">No matches for &ldquo;{deferred.trim()}&rdquo;</p>
              <p className="text-sm text-muted-foreground">Try another word, or browse the categories.</p>
            </div>
          ) : (
            <>
              <p className="py-2 text-sm text-muted-foreground">
                {results.length} {results.length === 1 ? "result" : "results"}
              </p>
              <ul className="divide-y divide-black/[0.06]">
                {results.map(({ item, category }) => (
                  <MenuRow key={item.id} item={item} label={category} onSelect={setSelected} />
                ))}
              </ul>
            </>
          )}
        </section>
      ) : (
        <div className="safe-px pb-12 sm:px-6">
          {featured.length ? (
            <section aria-label="Featured" className="pt-2 pb-4">
              <h2 className="text-h2 mb-3 font-bold">Featured</h2>
              <ul className="-mx-4 flex snap-x gap-3 no-scrollbar overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6">
                {featured.map((item) => (
                  <li key={item.id} className="w-40 shrink-0 snap-start">
                    <FeaturedCard item={item} onSelect={setSelected} />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <CategoryNav
            stickyTop="top-16"
            categories={categories.map((c) => ({ id: c.id, name: c.name, count: c.items.length }))}
          />
          {categories.map((category, ci) => (
            <section key={category.id} id={`cat-${category.id}`} className="scroll-mt-36 pt-6" aria-label={category.name}>
              <h2 className="text-h2 font-bold">{category.name}</h2>
              {category.description ? <p className="mt-0.5 text-sm text-muted-foreground">{category.description}</p> : null}
              {category.items.length ? (
                <ul className="mt-2 divide-y divide-black/[0.06]">
                  {category.items.map((item, ii) => (
                    <MenuRow key={item.id} item={item} eager={ci === 0 && ii < 4} onSelect={setSelected} />
                  ))}
                </ul>
              ) : (
                <p className="mt-3 rounded-xl bg-muted/60 p-4 text-sm text-muted-foreground">
                  Nothing in this category yet — ask our team what&apos;s available.
                </p>
              )}
            </section>
          ))}
          <p className="mt-8 text-center text-xs text-muted-foreground">
            Prices in {allItems[0]?.item.currency ?? "PKR"}. Ask staff about allergens.
          </p>
        </div>
      )}

      <ItemSheet item={selected} onOpenChange={(open) => !open && setSelected(null)} />
    </>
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

export function FeaturedCard({ item, onSelect }: { item: MenuItem; onSelect: (item: MenuItem) => void }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      className="pressable block w-full overflow-hidden rounded-2xl bg-white text-left shadow-[0_1px_2px_rgb(0_0_0/0.04),0_4px_16px_rgb(0_0_0/0.05)] ring-1 ring-black/[0.04] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {item.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- Cloudinary thumbnail
        <img
          src={cldUrl(item.imageUrl, { width: 320, height: 240 })}
          alt=""
          loading="lazy"
          className={cn("aspect-[4/3] w-full object-cover", !item.isAvailable && "grayscale")}
        />
      ) : (
        <span className="grid aspect-[4/3] w-full place-items-center bg-muted">
          <UtensilsIcon className="size-6 text-muted-foreground" aria-hidden />
        </span>
      )}
      <span className="block p-3">
        <span className="line-clamp-2 block text-base font-semibold">{item.name}</span>
        <span className="mt-1 block text-base font-bold tabular-nums">{formatMoney(item.priceMinor, item.currency)}</span>
      </span>
    </button>
  )
}

function MenuRow({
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
  return (
    <li className="reveal">
      <button
        type="button"
        onClick={() => onSelect(item)}
        className={cn(
          "pressable flex w-full items-center gap-3 rounded-lg py-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        )}
      >
        <span className="min-w-0 flex-1">
          {label ? <span className="block text-xs text-muted-foreground">{label}</span> : null}
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className={cn("text-base font-semibold", !item.isAvailable && "text-muted-foreground line-through")}>
              {item.name}
            </span>
            {item.isAvailable && item.isFeatured ? (
              <span className="rounded-full bg-brand-lime px-2 py-0.5 text-xs font-semibold text-brand-black">Featured</span>
            ) : null}
            {!item.isAvailable ? (
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">Sold out</span>
            ) : null}
          </span>
          {item.description ? (
            <span className="mt-1 line-clamp-2 block text-sm text-muted-foreground">{item.description}</span>
          ) : null}
          <span
            className={cn(
              "mt-2 block text-base font-bold tabular-nums",
              !item.isAvailable && "font-semibold text-muted-foreground line-through",
            )}
          >
            {formatMoney(item.priceMinor, item.currency)}
          </span>
        </span>
        {item.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- Cloudinary resizes and picks the format
          <img
            src={cldUrl(item.imageUrl, { width: 192, height: 192 })}
            srcSet={`${cldUrl(item.imageUrl, { width: 192, height: 192 })} 1x, ${cldUrl(item.imageUrl, { width: 384, height: 384 })} 2x`}
            alt=""
            width={80}
            height={80}
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            className={cn("size-20 shrink-0 rounded-xl bg-muted object-cover", !item.isAvailable && "opacity-60 grayscale")}
          />
        ) : null}
      </button>
    </li>
  )
}
