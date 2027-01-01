import type { Metadata } from "next"
import Link from "next/link"
import { Suspense, type ReactNode } from "react"
import { ChevronDownIcon, ClockIcon, GlobeIcon, MailIcon, MapPinIcon, PhoneIcon, Share2Icon, StarIcon, StoreIcon } from "lucide-react"
import { ScanIntro, ScanIntroGate } from "@/components/scan-intro"
import { Skeleton } from "@/components/ui/skeleton"
import { Tracker } from "@/features/engagement/components/tracker"
import { LoyaltyTeaser } from "@/features/loyalty/components/loyalty-teaser"
import { getCachedOffer } from "@/features/loyalty/queries"
import { menuCountLine } from "@/features/menu/format"
import { MAX_FEATURED } from "@/features/menu/featured"
import { FeaturedDishes, type DishCard } from "@/features/menu/components/public/featured-dishes"
import { getPublicMenu, type MenuItem } from "@/features/menu/queries"
import { MenuBar } from "@/features/public-page/components/menu-bar"
import { MenuCard } from "@/features/public-page/components/menu-card"
import { Greeting, OpenBadge, OpenNow, WeekHours } from "@/features/public-page/components/open-status"
import { QuickActions } from "@/features/public-page/components/quick-actions"
import { ShareButton } from "@/features/public-page/components/share-button"
import { SocialIcon } from "@/features/public-page/components/social-icon"
import { SwipeNav } from "@/features/public-page/components/swipe-nav"
import { hasAnyHours } from "@/features/public-page/hours"
import { getPublicRestaurant, requirePublicRestaurant, type PublicRestaurant } from "@/features/public-page/queries"
import { SOCIAL_LABELS } from "@/features/public-page/schemas"
import { cn } from "cn"
import { cldSrcSet, cldUrl } from "@/lib/cloudinary-url"
import { formatPhoneForDisplay } from "@/lib/phone"
import { buildRestaurantMetadata } from "@/lib/seo/restaurant"
import { isLoyaltyEnabled } from "@/lib/engines/loyalty"
import { initials } from "@/lib/initials"

export async function generateMetadata({ params }: PageProps<"/b/[slug]">): Promise<Metadata> {
  const { slug } = await params
  const state = await getPublicRestaurant(slug.toLowerCase())
  if (state.kind !== "active") return { title: "Mooko", robots: { index: false } }
  const r = state.restaurant
  // og:image comes from ./opengraph-image.tsx (name + QR card), so no `images` here.
  return buildRestaurantMetadata({ slug: r.slug, name: r.name, description: r.description?.slice(0, 160) })
}

export default function RestaurantPage({ params }: PageProps<"/b/[slug]">) {
  return (
    <main className="min-h-dvh bg-background">
      <ScanIntroGate />
      <Suspense fallback={<ProfileSkeleton />}>
        <Profile params={params} />
      </Suspense>
    </main>
  )
}

async function Profile({ params }: Pick<PageProps<"/b/[slug]">, "params">) {
  const { slug } = await params
  const r = await requirePublicRestaurant(slug.toLowerCase())

  const s = r.sections
  const menu = s.menu ? await getPublicMenu(r.id) : null
  // V2 loyalty (M5): only while the flag is on, and only when the restaurant runs a stamp card.
  const offer = isLoyaltyEnabled() ? await getCachedOffer(r.id) : null
  const categories = menu?.categories.filter((c) => c.items.length > 0) ?? []
  const items = categories.flatMap((c) => c.items)
  const hasMenu = items.length > 0
  const menuHref = `/b/${r.slug}/menu`
  const countLine = menuCountLine(items.length, categories.length)
  const featured = items.filter((i) => i.isFeatured).slice(0, MAX_FEATURED)
  // Today's pick: the first featured dish guests can order that has a photo.
  const lead = featured.find((i) => i.isAvailable && i.imageUrl) ?? null

  const address = s.contact ? r.address : null
  const mapsUrl = s.contact ? (r.googleMapsUrl ?? (r.address ? mapsLink(r.name, r.address, r.city) : null)) : null
  const reviewUrl = s.reviews ? r.googleReviewUrl : null
  const showHours = s.hours && hasAnyHours(r.hours)

  return (
    <article className={cn(hasMenu && "max-lg:pb-[calc(5.5rem+env(safe-area-inset-bottom))]")}>
      {/* Fixed overlay; rendered here because it needs the name. The gate script above already ran. */}
      <ScanIntro name={r.name} />
      <Tracker restaurantId={r.id} view="profile_view" />

      {/* Phones and tablets: one column. From 1024px: who and what on the left, dishes and details on the right. */}
      <div className="safe-px mx-auto grid max-w-5xl items-start gap-6 pt-4 pb-8 md:px-8 lg:grid-cols-2 lg:gap-8">
        <div className="flex min-w-0 flex-col gap-4">
          <Hero r={r} showHours={showHours} reviewUrl={reviewUrl} />

          {hasMenu ? (
            <>
              <section id="menu-card" aria-label="Menu" className="rise [--i:1]">
                <MenuCard href={menuHref} detail={countLine} />
              </section>
              <SwipeNav left={menuHref} />
            </>
          ) : null}

          <QuickActions
            restaurantId={r.id}
            restaurantSlug={r.slug}
            restaurantName={r.name}
            wifi={s.wifi && r.hasWifi}
            feedback={s.feedback}
            directionsUrl={mapsUrl}
            reviewUrl={reviewUrl}
            menuHref={hasMenu ? menuHref : null}
            cardHref={offer ? `/me/card/${r.slug}` : null}
            className="rise [--i:2]"
          />

          {offer ? (
            <LoyaltyTeaser
              slug={r.slug}
              name={r.name}
              logoUrl={r.logoUrl}
              stampsRequired={offer.stampsRequired}
              rewardLabel={offer.rewardLabel}
              className="rise [--i:3]"
            />
          ) : null}
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          {hasMenu ? (
            <FeaturedDishes
              lead={lead ? { ...dishCard(lead), description: lead.description } : null}
              featured={featured.filter((i) => i !== lead).map(dishCard)}
              dishes={items.map(dishCard)}
              restaurantSlug={r.slug}
            />
          ) : null}
          <Info r={r} showHours={showHours} address={address} mapsUrl={mapsUrl} />
        </div>
      </div>

      <footer className="pb-4 text-center text-[0.75rem] font-medium text-muted-foreground lg:pb-6">
        <Link href="/" className="inline-flex min-h-11 items-center px-3 hover:text-foreground">
          Powered by Mooko
        </Link>
      </footer>
      {hasMenu ? <MenuBar href={menuHref} detail={countLine} /> : null}
    </article>
  )
}

/**
 * The photo itself fades out into the black card, and is gone a little before the cover ends: a dark
 * layer on top left a thin line of photo at that edge on some screens.
 */
const COVER_FADE =
  "[mask-image:linear-gradient(to_bottom,#000_40%,rgb(0_0_0/0.8)_55%,rgb(0_0_0/0.42)_72%,rgb(0_0_0/0.12)_86%,transparent_96%)]"

/**
 * The card behind the cover: light at the rounded top corners, where black showed through as a dark
 * line, and black before the photo starts to fade (40%).
 */
const COVER_BACK = "bg-[linear-gradient(var(--color-muted)_2rem,var(--color-brand-black)_5.5rem)]"

/** Black card: cover, open badge, share, logo, greeting, name, rating, description, socials. */
function Hero({ r, showHours, reviewUrl }: { r: PublicRestaurant; showHours: boolean; reviewUrl: string | null }) {
  const place = [r.category, r.city].filter(Boolean).join(" · ")
  // WhatsApp first: the one guests use most.
  const socials = (r.sections.socials ? [...r.socials] : []).sort(
    (a, b) => Number(b.platform === "whatsapp") - Number(a.platform === "whatsapp"),
  )
  const count = r.rating ? `${r.rating.total} ${r.rating.total === 1 ? "rating" : "ratings"}` : ""
  const ratingText = r.rating ? `Rated ${r.rating.average.toFixed(1)} out of 5 from ${count}` : ""
  const rating = r.rating ? (
    <>
      <StarIcon className="size-3.5 fill-current text-brand-lime" aria-hidden />
      {r.rating.average.toFixed(1)}
      <span className={cn("text-[#D4D4CE]", reviewUrl && "underline underline-offset-4")}>{count}</span>
    </>
  ) : null

  return (
    <section aria-label="About" className={cn("rise overflow-hidden rounded-3xl text-white", COVER_BACK)}>
      <div className="relative h-56 overflow-hidden lg:h-64">
        <div className={cn("size-full overflow-hidden", COVER_FADE)}>
          <div className="cover-drift size-full">
            <Cover r={r} />
          </div>
        </div>
        {/* Keeps the badge and share button clear on bright photos. */}
        <div aria-hidden className="absolute inset-x-0 top-0 h-1/2 bg-linear-to-b from-brand-black/40 to-transparent" />
        <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          {showHours ? <OpenBadge hours={r.hours} timeZone={r.timezone} /> : null}
          <ShareButton
            title={r.name}
            url={`/b/${r.slug}`}
            className="pressable ml-auto grid size-11 shrink-0 place-items-center rounded-full bg-white text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-lime"
          >
            <Share2Icon className="size-5" aria-hidden />
            <span className="sr-only">Share {r.name}</span>
          </ShareButton>
        </div>
      </div>

      <div className="relative -mt-14 flex flex-col gap-3 px-5 pb-4">
        <div className="flex items-center gap-3.5">
          <LogoBadge r={r} />
          <div className="min-w-0 flex-1">
            <Greeting timeZone={r.timezone} />
            <h1
              title={r.name}
              className="truncate font-heading text-[1.75rem] leading-[2.125rem] font-bold tracking-tight max-[359px]:text-2xl"
            >
              {r.name}
            </h1>
          </div>
        </div>

        {rating || place ? (
          <p className="flex flex-wrap items-center gap-x-1.5 text-[0.8125rem] leading-[1.125rem] font-medium text-[#D4D4CE]">
            {rating && reviewUrl ? (
              <a
                href={reviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-track="review_click"
                aria-label={`${ratingText}. Review on Google`}
                className="-my-3.5 inline-flex min-h-11 items-center gap-1.5 text-white tabular-nums"
              >
                {rating}
              </a>
            ) : rating ? (
              <span role="img" aria-label={ratingText} className="inline-flex items-center gap-1.5 text-white tabular-nums">
                {rating}
              </span>
            ) : null}
            {place ? (
              <span>
                {rating ? <span aria-hidden>· </span> : null}
                {place}
              </span>
            ) : null}
          </p>
        ) : null}

        {r.description ? (
          <p className="text-[0.9375rem] leading-[1.375rem] text-pretty whitespace-pre-line text-[#D4D4CE]">{r.description}</p>
        ) : null}

        {socials.length ? (
          <div role="group" aria-label="Socials" className="mt-1 flex flex-wrap gap-2.5 border-t border-white/10 pt-3">
            {socials.map((x) => (
              <a
                key={x.platform}
                href={x.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={SOCIAL_LABELS[x.platform]}
                data-track="social_click"
                className="pressable grid size-11 place-items-center rounded-full bg-white/10 transition-colors hover:bg-brand-lime hover:text-brand-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-lime"
              >
                <SocialIcon platform={x.platform} size={20} className="size-5 shrink-0" />
              </a>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  )
}

const ROW_LINK = "flex min-h-11 items-center gap-3 text-[0.9375rem] break-all underline underline-offset-4"

/** Opening hours, contact and branches in one panel. Nothing when there is nothing to show. */
function Info({
  r,
  showHours,
  address,
  mapsUrl,
}: {
  r: PublicRestaurant
  showHours: boolean
  address: string | null
  mapsUrl: string | null
}) {
  const s = r.sections
  const contact = s.contact && (r.phone || r.email || r.website)
  // The first place is the restaurant's own address; the rest are its other branches.
  const main = r.branches.find((b) => b.isDefault)
  const others = s.branches ? r.branches.filter((b) => !b.isDefault) : []
  const places = [
    ...(address || mapsUrl
      ? [{ id: "main", name: others.length && main ? (/\bmain\b/i.test(main.name) ? main.name : `${main.name} (main)`) : r.name, address, city: r.city, phone: null, href: mapsUrl }]
      : []),
    // A city alone would only find the city.
    ...others.map((b) => ({ ...b, href: b.address ? mapsLink(r.name, b.address, b.city) : null })),
  ]
  if (!showHours && !contact && !places.length) return null

  return (
    <section aria-label="Details" className="rise divide-y overflow-hidden rounded-2xl border bg-white [--i:6]">
      {showHours ? (
        <Fold icon={<ClockIcon />} title="Opening hours" aside={<OpenNow hours={r.hours} timeZone={r.timezone} />}>
          <WeekHours hours={r.hours} timeZone={r.timezone} />
        </Fold>
      ) : null}

      {contact ? (
        <Fold icon={<PhoneIcon />} title="Contact">
          {r.phone ? (
            <a href={`tel:${r.phone}`} data-track="contact_click" className={ROW_LINK}>
              <PhoneIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              {formatPhoneForDisplay(r.phone)}
            </a>
          ) : null}
          {r.email ? (
            <a href={`mailto:${r.email}`} data-track="contact_click" className={ROW_LINK}>
              <MailIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              {r.email}
            </a>
          ) : null}
          {r.website ? (
            <a href={r.website} target="_blank" rel="noopener noreferrer" data-track="contact_click" className={ROW_LINK}>
              <GlobeIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              {r.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
            </a>
          ) : null}
        </Fold>
      ) : null}

      {places.length ? (
        <Fold icon={<StoreIcon />} title="Find us" aside={places.length > 1 ? `${places.length} branches` : r.city}>
          <ul className="space-y-3">
            {places.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[0.9375rem] leading-5 font-semibold break-words">{p.name}</p>
                  {p.address || p.city ? (
                    <p className="text-[0.8125rem] leading-[1.1875rem] break-words text-muted-foreground">
                      {[p.address, p.city].filter(Boolean).join(", ")}
                    </p>
                  ) : null}
                  {p.phone ? (
                    <a
                      href={`tel:${p.phone}`}
                      data-track="contact_click"
                      className="inline-flex min-h-11 items-center text-[0.8125rem] underline underline-offset-4"
                    >
                      {formatPhoneForDisplay(p.phone)}
                    </a>
                  ) : null}
                </div>
                {p.href ? (
                  <a
                    href={p.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-track="directions_click"
                    aria-label={`Directions to ${p.name}`}
                    className="pressable grid size-11 shrink-0 place-items-center rounded-full bg-muted transition-colors hover:bg-border"
                  >
                    <MapPinIcon className="size-5" aria-hidden />
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        </Fold>
      ) : null}
    </section>
  )
}

/** Only what the dish cards show: this list is sent with the page. */
function dishCard(i: MenuItem): DishCard {
  return {
    id: i.id,
    name: i.name,
    imageUrl: i.imageUrl,
    priceMinor: i.priceMinor,
    regularPriceMinor: i.regularPriceMinor,
    currency: i.currency,
    isAvailable: i.isAvailable,
    featuredBadge: i.featuredBadge,
  }
}

function mapsLink(...place: (string | null)[]) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.filter(Boolean).join(", "))}`
}

/** Native <details>: keyboard and screen-reader friendly, works before hydration. */
function Fold({ icon, title, aside, children }: { icon: ReactNode; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <details className="group">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="shrink-0 text-muted-foreground [&_svg]:size-5">
          {icon}
        </span>
        <h2 className="shrink-0 text-[0.9375rem] font-semibold">{title}</h2>
        <span className="ml-auto truncate text-[0.8125rem] text-muted-foreground">{aside}</span>
        <ChevronDownIcon
          className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none"
          aria-hidden
        />
      </summary>
      <div className="px-4 pb-4">{children}</div>
    </details>
  )
}

function Cover({ r }: { r: PublicRestaurant }) {
  return r.coverUrl ? (
    // eslint-disable-next-line @next/next/no-img-element -- Cloudinary does resizing/format; responsive srcset below
    <img
      src={cldUrl(r.coverUrl, { width: 800, height: 400 })}
      srcSet={cldSrcSet(r.coverUrl, [480, 800, 1200, 1600], 0.5)}
      sizes="(min-width: 1024px) 480px, 100vw"
      alt=""
      fetchPriority="high"
      className="settle size-full object-cover"
    />
  ) : (
    // No cover photo yet: a branded backdrop instead of an empty block.
    <div className="size-full bg-[radial-gradient(circle_at_15%_85%,#c7f36b_0,transparent_45%),radial-gradient(circle_at_88%_15%,#9fd13f_0,transparent_40%),linear-gradient(140deg,#3a3d36,#111)]" />
  )
}

/** Round logo with a black edge, half over the cover. */
function LogoBadge({ r }: { r: PublicRestaurant }) {
  return (
    <div className="size-18 shrink-0 overflow-hidden rounded-full border-4 border-brand-black bg-brand-lime max-[359px]:size-14">
      {r.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- Cloudinary-optimised logo
        <img src={cldUrl(r.logoUrl, { width: 144, height: 144 })} alt="" width={72} height={72} className="size-full bg-white object-cover" />
      ) : (
        <span aria-hidden className="grid size-full place-items-center font-heading text-xl font-extrabold tracking-tight text-brand-black">
          {initials(r.name)}
        </span>
      )}
    </div>
  )
}

function ProfileSkeleton() {
  return (
    <div
      className="safe-px mx-auto grid max-w-5xl items-start gap-6 pt-4 pb-8 md:px-8 lg:grid-cols-2 lg:gap-8"
      aria-busy="true"
      aria-label="Loading"
    >
      <div className="flex flex-col gap-4">
        <Skeleton className="h-112 w-full rounded-3xl" />
        <Skeleton className="h-17 w-full rounded-2xl" />
        <Skeleton className="h-22 w-full rounded-2xl" />
      </div>
      <Skeleton className="h-80 w-full rounded-3xl" />
    </div>
  )
}
