"use client"

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { ArrowLeftIcon, SearchIcon, SearchXIcon, UtensilsIcon, XIcon } from "lucide-react"
import { cn } from "cn"
import { Input } from "@/components/ui/input"
import { cldUrl } from "@/lib/cloudinary-url"
import { itemMetaLine, itemPriceLabel } from "../../format"
import type { MenuCategory, MenuItem } from "../../queries"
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
  const results = useMemo(() => {
    const q = fold(deferred.trim())
    if (!q) return null
    return allItems.filter(({ item, category }) => fold(`${item.name} ${item.description ?? ""} ${category}`).includes(q))
  }, [allItems, deferred])

  const shown = active === ALL ? categories : categories.filter((c) => c.id === active)
  const hasItems = allItems.length > 0

  return (
    <>
      <header className="safe-px safe-pt sticky top-0 z-30 flex min-h-16 items-center gap-3 border-b bg-background sm:px-6">
        <Link
          href={`/b/${restaurantSlug}`}
          className="grid size-11 shrink-0 place-items-center rounded-full border bg-white transition-colors hover:bg-muted"
          aria-label={`Back to ${restaurantName}`}
        >
          <ArrowLeftIcon className="size-5" aria-hidden />
        </Link>
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- Cloudinary-sized logo
          <img
            src={cldUrl(logoUrl, { width: 80, height: 80 })}
            alt=""
            className="size-10 shrink-0 rounded-full object-cover ring-1 ring-black/10"
          />
        ) : (
          <span
            aria-hidden
            className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-lime font-heading text-sm font-bold text-brand-black"
          >
            {restaurantName.trim().charAt(0).toUpperCase()}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="font-heading text-lg leading-tight font-bold">Menu</h1>
          <p className="truncate text-xs text-muted-foreground" dir="auto">
            {restaurantName}
          </p>
        </div>
      </header>

      {!hasItems && categories.length === 0 ? (
        <EmptyMenu />
      ) : (
        <div className="safe-px flex flex-col gap-4 pt-4 pb-10 sm:px-6">
          {hasItems ? (
            <div className="relative">
              <SearchIcon
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Escape" && setQuery("")}
                placeholder="Search the menu"
                aria-label="Search the menu"
                enterKeyHint="search"
                className="h-12 rounded-xl bg-white pr-11 pl-10 [&::-webkit-search-cancel-button]:hidden"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute top-1/2 right-1 grid size-10 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:text-foreground"
                  aria-label="Clear search"
                >
                  <XIcon className="size-4" aria-hidden />
                </button>
              ) : null}
            </div>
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
                  <ul className="flex flex-col gap-3">
                    {results.map(({ item, category }) => (
                      <MenuRow key={item.id} item={item} label={category} onSelect={setSelected} />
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
                  className="-mx-4 flex gap-2 no-scrollbar overflow-x-auto px-4 sm:-mx-6 sm:px-6"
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
                          ? "border-brand-black bg-brand-black text-white"
                          : "bg-white text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              ) : null}

              {active === ALL && featured.length ? (
                <section aria-label="Featured" className="flex flex-col gap-3">
                  <SectionHead title="Featured" />
                  <ul
                    className={cn(
                      "flex gap-3",
                      featured.length > 1 &&
                        "-mx-4 snap-x scroll-px-4 no-scrollbar overflow-x-auto px-4 sm:-mx-6 sm:scroll-px-6 sm:px-6",
                    )}
                  >
                    {featured.map((item, i) => (
                      <li key={item.id} className={cn("snap-start", featured.length > 1 ? "w-[85%] shrink-0" : "w-full")}>
                        <FeaturedCard item={item} eager={i === 0} onSelect={setSelected} />
                      </li>
                    ))}
                  </ul>
                </section>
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
                    <ul className="flex flex-col gap-3">
                      {category.items.map((item, ii) => (
                        <MenuRow key={item.id} item={item} eager={ci === 0 && ii < 4} onSelect={setSelected} />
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
      <h2 className="font-heading text-base font-bold">{title}</h2>
      {count ? <span className="shrink-0 text-sm text-muted-foreground tabular-nums">{count}</span> : null}
    </div>
  )
}

function SoldOut() {
  return <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">Sold out</span>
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

function FeaturedCard({ item, eager, onSelect }: { item: MenuItem; eager: boolean; onSelect: (item: MenuItem) => void }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      className="block w-full overflow-hidden rounded-2xl border bg-white text-left transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {item.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- Cloudinary resizes and picks the format
        <img
          src={cldUrl(item.imageUrl, { width: 600, height: 352 })}
          srcSet={`${cldUrl(item.imageUrl, { width: 600, height: 352 })} 1x, ${cldUrl(item.imageUrl, { width: 1200, height: 704 })} 2x`}
          alt=""
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          className={cn("h-44 w-full bg-muted object-cover", !item.isAvailable && "grayscale")}
        />
      ) : null}
      <span className="flex items-start justify-between gap-3 p-4">
        <span className="min-w-0">
          <span className="block font-heading font-semibold">{item.name}</span>
          {item.description ? (
            <span className="mt-1 line-clamp-2 block text-sm text-muted-foreground">{item.description}</span>
          ) : null}
          {itemMetaLine(item) ? <span className="mt-1 block text-xs text-muted-foreground">{itemMetaLine(item)}</span> : null}
          {!item.isAvailable ? (
            <span className="mt-2 inline-flex">
              <SoldOut />
            </span>
          ) : null}
        </span>
        <span className="shrink-0 font-heading font-semibold tabular-nums">{itemPriceLabel(item)}</span>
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
    // The id lets the dashboard preview scroll to an item after it's edited (not on search results).
    <li id={label ? undefined : `item-${item.id}`} className="scroll-mt-32">
      <button
        type="button"
        onClick={() => onSelect(item)}
        className="flex w-full items-center gap-3 rounded-2xl border bg-white p-3 text-left transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {item.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- Cloudinary resizes and picks the format
          <img
            src={cldUrl(item.imageUrl, { width: 160, height: 160 })}
            srcSet={`${cldUrl(item.imageUrl, { width: 160, height: 160 })} 1x, ${cldUrl(item.imageUrl, { width: 320, height: 320 })} 2x`}
            alt=""
            width={80}
            height={80}
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            className={cn("size-20 shrink-0 rounded-xl bg-muted object-cover", !item.isAvailable && "opacity-60 grayscale")}
          />
        ) : null}
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          {label ? <span className="text-xs text-muted-foreground">{label}</span> : null}
          <span className="flex items-start justify-between gap-2">
            <span className={cn("font-heading text-sm font-semibold", !item.isAvailable && "text-muted-foreground")}>
              {item.name}
            </span>
            <span
              className={cn(
                "shrink-0 font-heading text-sm font-semibold tabular-nums",
                !item.isAvailable && "text-muted-foreground line-through",
              )}
            >
              {itemPriceLabel(item)}
            </span>
          </span>
          {item.description ? <span className="line-clamp-2 text-sm text-muted-foreground">{item.description}</span> : null}
          {itemMetaLine(item) ? <span className="text-xs text-muted-foreground">{itemMetaLine(item)}</span> : null}
          {!item.isAvailable ? (
            <span className="inline-flex">
              <SoldOut />
            </span>
          ) : null}
        </span>
      </button>
    </li>
  )
}
