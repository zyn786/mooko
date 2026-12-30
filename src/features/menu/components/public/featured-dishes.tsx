"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowRightIcon, HeartIcon, UtensilsIcon } from "lucide-react"
import { cn } from "cn"
import { cldUrl } from "@/lib/cloudinary-url"
import { formatMoney } from "@/lib/money"
import { FEATURED_BADGE_LABELS } from "../../featured"
import type { MenuItem } from "../../queries"
import { useFavourites } from "../../use-favourites"
import { FavouriteButton, percentOff, Price, SoldOut } from "./item-parts"

/** What the cards need; the page sends every dish (a favourite can be any of them), so keep it small. */
export type DishCard = Pick<
  MenuItem,
  "id" | "name" | "imageUrl" | "priceMinor" | "regularPriceMinor" | "currency" | "isAvailable" | "featuredBadge"
>

const LEAD_WIDTHS = [480, 800, 1200]

/**
 * Restaurant page: the dishes the owner marked Featured (one large, the rest as a row) and the
 * guest's own favourites. Every card opens that dish on the menu. Nothing when there are neither.
 */
export function FeaturedDishes({
  lead,
  featured,
  dishes,
  restaurantSlug,
  className,
}: {
  /** The large card: a featured dish in stock with a photo, or null. */
  lead: (DishCard & { description: string | null }) | null
  /** The other featured dishes. */
  featured: DishCard[]
  dishes: DishCard[]
  restaurantSlug: string
  className?: string
}) {
  const [favourites, toggle] = useFavourites(restaurantSlug)
  const [tab, setTab] = useState<"featured" | "favourites">("featured")
  const saved = dishes.filter((d) => favourites.has(d.id))
  const menuHref = `/b/${restaurantSlug}/menu`
  const hrefOf = (d: DishCard) => `${menuHref}?dish=${d.id}`

  // One featured dish (or none): no tabs, favourites follow under their own title.
  const showTabs = featured.length > 0
  const showSaved = !showTabs || tab === "favourites"
  const row = showSaved ? saved : featured
  if (!lead && !featured.length && !saved.length) return null

  return (
    <section aria-labelledby="featured-heading" className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between gap-2">
        <h2 id="featured-heading" className="font-heading text-[1.0625rem] font-bold tracking-[-0.015em]">
          {lead || featured.length ? "Featured menu" : "Your favourites"}
        </h2>
        <Link
          href={menuHref}
          className="pressable relative hit-target inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-muted-foreground hover:text-foreground"
        >
          See all
          <ArrowRightIcon className="size-4" aria-hidden />
        </Link>
      </div>

      {lead ? <LeadCard dish={lead} href={hrefOf(lead)} favourite={favourites.has(lead.id)} onToggle={toggle} /> : null}

      {showTabs ? (
        <div role="group" aria-label="Show dishes" className="grid h-12 grid-cols-2 gap-1 rounded-full bg-muted p-1">
          {(["featured", "favourites"] as const).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={tab === t}
              onClick={() => setTab(t)}
              className={cn(
                "relative hit-target rounded-full text-sm font-semibold transition-colors",
                tab === t ? "bg-brand-black text-white" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t === "featured" ? "Featured" : saved.length ? `Favourites · ${saved.length}` : "Favourites"}
            </button>
          ))}
        </div>
      ) : lead && saved.length ? (
        <h3 className="pt-1 font-heading text-[1.0625rem] font-bold tracking-[-0.015em]">Your favourites</h3>
      ) : null}

      {row.length ? (
        // Phones: a swipe row. Tablets and up: a grid with every card visible.
        <ul
          key={showSaved ? "favourites" : "featured"}
          aria-label={showSaved ? "Your favourites" : "Featured dishes"}
          className="-mx-5 flex snap-x scroll-px-5 no-scrollbar gap-3 overflow-x-auto overscroll-x-contain px-5 sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0"
        >
          {row.map((d) => (
            <SmallCard key={d.id} dish={d} href={hrefOf(d)} favourite={favourites.has(d.id)} onToggle={toggle} />
          ))}
        </ul>
      ) : showTabs ? (
        <p className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-input px-6 text-center text-sm text-muted-foreground">
          <HeartIcon className="size-5" aria-hidden />
          Tap a heart to keep a dish here. It stays on this phone.
        </p>
      ) : null}
    </section>
  )
}

type CardProps = { href: string; favourite: boolean; onToggle: (id: string) => void }

/** The dish name is the link and covers the whole card; the heart sits above it. */
const COVER_LINK =
  "outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring"

function LeadCard({ dish, href, favourite, onToggle }: CardProps & { dish: DishCard & { description: string | null } }) {
  const off = percentOff(dish)
  return (
    <article className="relative isolate flex h-72 flex-col justify-end overflow-hidden rounded-2xl bg-brand-black text-white md:h-80">
      {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary-sized image */}
      <img
        src={cldUrl(dish.imageUrl!, { width: 800, height: 533 })}
        srcSet={LEAD_WIDTHS.map((w) => `${cldUrl(dish.imageUrl!, { width: w, height: Math.round((w * 2) / 3) })} ${w}w`).join(", ")}
        sizes="(min-width: 1024px) 700px, (min-width: 768px) 704px, (min-width: 640px) 528px, 100vw"
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 -z-10 size-full object-cover"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(17_17_17/0.95)_10%,rgb(17_17_17/0.65)_40%,transparent_75%)]"
      />
      <span className="absolute top-3 left-3 rounded-full bg-brand-lime px-2.5 py-1 text-xs font-semibold text-brand-black">
        {dish.featuredBadge ? FEATURED_BADGE_LABELS[dish.featuredBadge] : "Featured"}
      </span>
      <FavouriteButton item={dish} on={favourite} onToggle={onToggle} className="absolute top-1.5 right-1.5 z-10 text-foreground" />
      <div className="space-y-1.5 p-4 sm:p-5">
        <h3 className="font-heading text-[1.375rem] leading-7 font-bold tracking-tight text-pretty break-words">
          <Link href={href} prefetch={false} className={COVER_LINK}>
            {dish.name}
          </Link>
        </h3>
        {dish.description ? <p className="line-clamp-2 text-sm text-white/80">{dish.description}</p> : null}
        <p className="flex items-baseline gap-2 font-semibold text-brand-lime tabular-nums">
          {formatMoney(dish.priceMinor, dish.currency)}
          {off ? (
            <>
              <span className="sr-only">, regular price </span>
              <s className="text-sm font-medium text-white/70">{formatMoney(dish.regularPriceMinor!, dish.currency)}</s>
            </>
          ) : null}
        </p>
      </div>
    </article>
  )
}

function SmallCard({ dish, href, favourite, onToggle }: CardProps & { dish: DishCard }) {
  return (
    <li className="relative flex w-44 shrink-0 snap-start flex-col overflow-hidden rounded-2xl border bg-white transition-colors hover:border-input md:w-auto">
      <div className="relative h-36 bg-muted">
        {dish.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- Cloudinary-sized image
          <img
            src={cldUrl(dish.imageUrl, { width: 240, height: 144 })}
            srcSet={[1, 2, 3].map((x) => `${cldUrl(dish.imageUrl!, { width: 240 * x, height: 144 * x })} ${x}x`).join(", ")}
            alt=""
            loading="lazy"
            decoding="async"
            className={cn("size-full object-cover", !dish.isAvailable && "grayscale")}
          />
        ) : (
          <span className="grid size-full place-items-center">
            <UtensilsIcon className="size-6 text-muted-foreground/60" aria-hidden />
          </span>
        )}
        {!dish.isAvailable ? (
          <SoldOut className="absolute top-2.5 left-2.5" />
        ) : dish.featuredBadge ? (
          <span className="absolute top-2.5 left-2.5 rounded-full bg-brand-lime px-2 py-0.5 text-xs font-semibold text-brand-black">
            {FEATURED_BADGE_LABELS[dish.featuredBadge]}
          </span>
        ) : null}
        <FavouriteButton item={dish} on={favourite} onToggle={onToggle} className="absolute top-0.5 right-0.5 z-10" />
      </div>
      <div className="flex flex-1 flex-col justify-between gap-2 p-3">
        <h3 className="line-clamp-2 font-heading text-[0.9375rem] leading-snug font-semibold break-words">
          <Link href={href} prefetch={false} className={COVER_LINK}>
            {dish.name}
          </Link>
        </h3>
        <Price item={dish} />
      </div>
    </li>
  )
}
