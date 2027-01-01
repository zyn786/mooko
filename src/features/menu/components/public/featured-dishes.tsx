"use client"

import { useLayoutEffect, useRef, useState } from "react"
import Link from "next/link"
import { ChevronRightIcon, HeartIcon, SparklesIcon, UtensilsIcon } from "lucide-react"
import { cn } from "cn"
import { cheerMascot } from "@/components/mascot/engine"
import { guestToast } from "@/features/public-page/guest-toast"
import { cldUrl } from "@/lib/cloudinary-url"
import { formatMoney } from "@/lib/money"
import { FEATURED_BADGE_LABELS } from "../../featured"
import type { MenuItem } from "../../queries"
import { useFavourites } from "../../use-favourites"
import { FavouriteButton, percentOff, SoldOut } from "./item-parts"

/** What the cards need; the page sends every dish (a favourite can be any of them), so keep it small. */
export type DishCard = Pick<
  MenuItem,
  "id" | "name" | "imageUrl" | "priceMinor" | "regularPriceMinor" | "currency" | "isAvailable" | "featuredBadge"
>

const LEAD_WIDTHS = [480, 800, 1200]
const TITLE = "font-heading text-[1.375rem] leading-7 font-bold tracking-tight"

/**
 * Restaurant page: today's pick (the owner's first featured dish with a photo), then the other
 * featured dishes and the guest's own favourites. Every card opens that dish on the menu.
 */
export function FeaturedDishes({
  lead,
  featured,
  dishes,
  restaurantSlug,
}: {
  /** The large card: a featured dish in stock with a photo, or null. */
  lead: (DishCard & { description: string | null }) | null
  /** The other featured dishes. */
  featured: DishCard[]
  dishes: DishCard[]
  restaurantSlug: string
}) {
  const [favourites, toggleFavourite] = useFavourites(restaurantSlug)
  const [tab, setTab] = useState<"popular" | "favourites">("popular")
  const row = useRef<HTMLUListElement>(null)
  const favouritesTab = useRef<HTMLButtonElement>(null)
  const saved = dishes.filter((d) => favourites.has(d.id))
  const menuHref = `/b/${restaurantSlug}/menu`
  const hrefOf = (d: DishCard) => `${menuHref}?dish=${d.id}`

  // Nothing else featured: no tabs, the row holds the guest's favourites.
  const showTabs = featured.length > 0
  const showSaved = !showTabs || tab === "favourites"
  const shown = showSaved ? saved : featured
  useGlide(row, shown.map((d) => d.id).join())

  function toggle(id: string) {
    const added = !favourites.has(id)
    toggleFavourite(id)
    if (added) cheerMascot("love", "heart")
    // Its card leaves this row: keep the keyboard's place.
    else if (showSaved && id !== lead?.id) favouritesTab.current?.focus({ preventScroll: true })
    guestToast(added ? "Saved to your favourites" : "Removed from favourites")
  }

  return (
    <>
      {lead ? (
        <section aria-label="Today's pick" className="rise [--i:4]">
          <LeadCard dish={lead} href={hrefOf(lead)} favourite={favourites.has(lead.id)} onToggle={toggle} />
        </section>
      ) : null}

      {showTabs || saved.length ? (
        <section aria-labelledby="popular-title" className="rise [--i:5]">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id="popular-title" className={TITLE}>
              {showTabs ? "Guests love" : "Your favourites"}
            </h2>
            <Link
              href={menuHref}
              className="pressable -my-1 inline-flex h-11 shrink-0 items-center gap-1 rounded-full border bg-white pr-3 pl-4 text-[0.8125rem] font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Full menu
              <ChevronRightIcon className="size-4" aria-hidden />
            </Link>
          </div>

          {showTabs ? (
            <div role="group" aria-label="Show dishes" className="relative mb-3 inline-grid grid-cols-2 rounded-full bg-muted p-1">
              <span
                aria-hidden
                className={cn(
                  "absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-brand-black [transition:translate_.35s_cubic-bezier(.3,1.2,.5,1)] motion-reduce:transition-none",
                  tab === "favourites" && "translate-x-full",
                )}
              />
              {(["popular", "favourites"] as const).map((t) => (
                <button
                  key={t}
                  ref={t === "favourites" ? favouritesTab : undefined}
                  type="button"
                  aria-pressed={tab === t}
                  onClick={() => {
                    setTab(t)
                    row.current?.scrollTo({ left: 0, behavior: "instant" })
                  }}
                  className="relative h-11 rounded-full px-4 text-[0.8125rem] font-medium whitespace-nowrap transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:text-white"
                >
                  {t === "popular" ? "Popular" : saved.length ? `Favourites · ${saved.length}` : "Favourites"}
                </button>
              ))}
            </div>
          ) : null}

          {shown.length ? (
            <ul
              ref={row}
              aria-label={showSaved ? "Your favourites" : "Popular dishes"}
              className="no-scrollbar -mx-5 flex snap-x scroll-px-5 gap-3 overflow-x-auto overscroll-x-contain px-5 md:-mx-8 md:scroll-px-8 md:px-8 lg:mx-0 lg:scroll-px-0 lg:px-0"
            >
              {shown.map((d) => (
                <SmallCard key={d.id} dish={d} href={hrefOf(d)} favourite={favourites.has(d.id)} onToggle={toggle} />
              ))}
            </ul>
          ) : (
            <p className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-input px-6 text-center text-[0.9375rem] text-muted-foreground">
              <HeartIcon className="size-5" aria-hidden />
              Tap a heart to keep a dish here
            </p>
          )}
        </section>
      ) : null}
    </>
  )
}

/** Cards that stay in the row glide to their new place; new ones fade in. */
function useGlide(row: React.RefObject<HTMLUListElement | null>, ids: string) {
  const places = useRef(new Map<string, number>())
  useLayoutEffect(() => {
    const before = places.current
    const cards = [...(row.current?.children ?? [])] as HTMLElement[]
    places.current = new Map(cards.map((el) => [el.dataset.dish!, el.offsetLeft]))
    if (!before.size || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const easing = "cubic-bezier(.2, 0, 0, 1)"
    cards.forEach((el, i) => {
      const was = before.get(el.dataset.dish!)
      if (was === undefined) {
        el.animate([{ opacity: 0, transform: "translateY(12px) scale(.97)" }, { opacity: 1, transform: "none" }], {
          duration: 320,
          delay: i * 50,
          easing,
          fill: "backwards",
        })
      } else if (was !== el.offsetLeft) {
        el.animate([{ transform: `translateX(${was - el.offsetLeft}px)` }, { transform: "none" }], { duration: 320, easing })
      }
    })
  }, [row, ids])
}

type CardProps = { href: string; favourite: boolean; onToggle: (id: string) => void }

/** The dish name is the link and covers the whole card; the heart sits above it. */
const COVER_LINK =
  "outline-none after:absolute after:inset-0 after:rounded-[inherit] focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring"
const ZOOM = "transition-transform duration-600 ease-(--ease-ios) group-hover:scale-[1.04] motion-reduce:transition-none"

function LeadCard({ dish, href, favourite, onToggle }: CardProps & { dish: DishCard & { description: string | null } }) {
  return (
    // Light behind the photo: black showed through the smoothed corners as a dark line.
    <article className="group relative isolate flex h-80 flex-col justify-end overflow-hidden rounded-3xl bg-muted text-white">
      {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary-sized image */}
      <img
        src={cldUrl(dish.imageUrl!, { width: 800, height: 640 })}
        srcSet={LEAD_WIDTHS.map((w) => `${cldUrl(dish.imageUrl!, { width: w, height: Math.round(w * 0.8) })} ${w}w`).join(", ")}
        sizes="(min-width: 1024px) 480px, 100vw"
        alt=""
        loading="lazy"
        decoding="async"
        className={cn("absolute inset-0 -z-10 size-full object-cover", ZOOM)}
      />
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-brand-black from-10% via-brand-black/60 via-40% to-transparent" />
      <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-brand-lime px-2.5 py-1 text-[0.75rem] leading-4 font-medium text-brand-black">
        <SparklesIcon className="size-3.5" aria-hidden />
        Today&apos;s pick
      </span>
      <FavouriteButton item={dish} on={favourite} onToggle={onToggle} className="absolute top-1.5 right-1.5 z-10 text-foreground" />
      <div className="p-5">
        <h2 className={cn(TITLE, "text-pretty break-words")}>
          <Link href={href} prefetch={false} className={cn(COVER_LINK, "focus-visible:after:outline-brand-lime")}>
            {dish.name}
          </Link>
        </h2>
        {dish.description ? (
          <p className="mt-1 line-clamp-3 text-[0.8125rem] leading-[1.1875rem] text-pretty text-[#D4D4CE]">{dish.description}</p>
        ) : null}
        <CardPrice dish={dish} className="mt-2 text-brand-lime" struck="text-white/70" />
      </div>
    </article>
  )
}

function SmallCard({ dish, href, favourite, onToggle }: CardProps & { dish: DishCard }) {
  return (
    <li
      data-dish={dish.id}
      className="group relative flex w-44 shrink-0 snap-start flex-col overflow-hidden rounded-2xl border bg-white transition-colors hover:border-input lg:w-[calc((100%-1.5rem)/3)]"
    >
      <div className="relative h-36 overflow-hidden bg-muted">
        {dish.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- Cloudinary-sized image
          <img
            src={cldUrl(dish.imageUrl, { width: 176, height: 144 })}
            srcSet={[1, 2, 3].map((x) => `${cldUrl(dish.imageUrl!, { width: 176 * x, height: 144 * x })} ${x}x`).join(", ")}
            alt=""
            loading="lazy"
            decoding="async"
            className={cn("size-full object-cover", ZOOM, !dish.isAvailable && "grayscale")}
          />
        ) : (
          <span className="grid size-full place-items-center">
            <UtensilsIcon className="size-6 text-muted-foreground/60" aria-hidden />
          </span>
        )}
        {!dish.isAvailable ? (
          <SoldOut className="absolute top-3 left-3" />
        ) : dish.featuredBadge ? (
          <span className="absolute top-3 left-3 rounded-full bg-brand-lime px-2.5 py-1 text-[0.75rem] leading-4 font-medium text-brand-black">
            {FEATURED_BADGE_LABELS[dish.featuredBadge]}
          </span>
        ) : null}
        <FavouriteButton item={dish} on={favourite} onToggle={onToggle} className="absolute top-1.5 right-1.5 z-10" />
      </div>
      <div className="flex flex-1 flex-col justify-between gap-2 p-3">
        <h3 className="font-heading text-base leading-[1.375rem] font-semibold tracking-tight text-pretty break-words">
          <Link href={href} prefetch={false} className={COVER_LINK}>
            {dish.name}
          </Link>
        </h3>
        <CardPrice dish={dish} className={cn("flex min-h-9 items-center", !dish.isAvailable && "text-muted-foreground")} struck="text-muted-foreground" />
      </div>
    </li>
  )
}

function CardPrice({ dish, className, struck }: { dish: DishCard; className?: string; struck: string }) {
  return (
    <p className={cn("flex-wrap gap-x-2 text-[0.9375rem] leading-5 font-semibold tabular-nums", className)}>
      {formatMoney(dish.priceMinor, dish.currency)}
      {percentOff(dish) ? (
        <>
          <span className="sr-only">, regular price </span>{" "}
          <s className={cn("text-[0.8125rem] font-medium", struck)}>{formatMoney(dish.regularPriceMinor!, dish.currency)}</s>
        </>
      ) : null}
    </p>
  )
}
