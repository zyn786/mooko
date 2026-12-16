import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { ArrowRightIcon, ChevronDownIcon, ClockIcon, PhoneIcon, Share2Icon, StarIcon, StoreIcon, UtensilsIcon } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { MenuHero } from "@/components/menu-hero"
import { ScanIntro, ScanIntroGate } from "@/components/scan-intro"
import { Skeleton } from "@/components/ui/skeleton"
import { Tracker } from "@/features/engagement/components/tracker"
import { FeedbackSheet } from "@/features/feedback/components/feedback-sheet"
import { LoyaltyTeaser } from "@/features/loyalty/components/loyalty-teaser"
import { getCachedOffer } from "@/features/loyalty/queries"
import { FEATURED_BADGE_LABELS, MAX_FEATURED } from "@/features/menu/featured"
import { Price, SoldOut } from "@/features/menu/components/public/menu-browser"
import { getPublicMenu, type MenuItem } from "@/features/menu/queries"
import { CoverStatusPill, HoursList, TodayHours } from "@/features/public-page/components/open-status"
import { ActionLinkTile } from "@/features/public-page/components/action-tile"
import { CompactTitleBar } from "@/features/public-page/components/compact-title-bar"
import { ContactList, type Contact } from "@/features/public-page/components/contact-list"
import { DirectionsSheet } from "@/features/public-page/components/directions-sheet"
import { ShareButton } from "@/features/public-page/components/share-button"
import { SocialIcon } from "@/features/public-page/components/social-icon"
import { SwipeNav } from "@/features/public-page/components/swipe-nav"
import { WifiButton } from "@/features/public-page/components/wifi-button"
import { hasAnyHours } from "@/features/public-page/hours"
import { getPublicRestaurant, requirePublicRestaurant, type PublicRestaurant } from "@/features/public-page/queries"
import { SOCIAL_LABELS } from "@/features/public-page/schemas"
import { cldSrcSet, cldUrl } from "@/lib/cloudinary-url"
import { formatPhoneForDisplay } from "@/lib/phone"
import { buildRestaurantMetadata } from "@/lib/seo/restaurant"
import { isLoyaltyEnabled, offerHeadline } from "@/lib/engines/loyalty"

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
    <main className="min-h-dvh bg-surface sm:bg-background sm:py-6">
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
  const hasMenu = Boolean(menu?.categories.some((c) => c.items.length > 0))
  const menuHref = `/b/${r.slug}/menu`
  const items = menu?.categories.flatMap((c) => c.items) ?? []
  const featured = items.filter((i) => i.isFeatured).slice(0, MAX_FEATURED)
  const mapsUrl =
    r.googleMapsUrl ??
    (r.address
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([r.name, r.address, r.city].filter(Boolean).join(", "))}`
      : null)

  // Contact card (accordion under Opening hours): phone, email, website.
  const contacts: Contact[] = s.contact
    ? [
        r.phone
          ? { kind: "phone" as const, href: `tel:${r.phone}`, label: "Phone", value: formatPhoneForDisplay(r.phone) }
          : null,
        r.email ? { kind: "email" as const, href: `mailto:${r.email}`, label: "Email", value: r.email } : null,
        r.website
          ? {
              kind: "website" as const,
              href: r.website,
              label: "Website",
              value: r.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""),
            }
          : null,
      ].filter((x): x is NonNullable<typeof x> => x !== null)
    : []
  const location = [r.address, r.city].filter(Boolean).join(", ")
  const showLocation = Boolean(s.contact && (location || mapsUrl))

  // Up to 3 real dish photos for the menu card: featured first, then any item with a photo.
  const thumbs = [...new Set([...featured, ...items].map((i) => i.imageUrl).filter((u): u is string => Boolean(u)))]
    .slice(0, 3)
    .map((url) => cldUrl(url, { width: 64, height: 64 }))

  // Dock: always this order (Wi-Fi, Map, Feedback, Reviews); a missing one is left out.
  const dock = [
    s.wifi && r.hasWifi ? <WifiButton key="wifi" restaurantId={r.id} networkName={r.wifiName} /> : null,
    showLocation ? (
      <DirectionsSheet
        key="directions"
        address={location || null}
        hint={r.city ?? "Directions"}
        mapsUrl={mapsUrl}
        hours={s.hours && hasAnyHours(r.hours) ? r.hours : null}
        timeZone={r.timezone}
      />
    ) : null,
    s.feedback ? (
      <FeedbackSheet
        key="feedback"
        restaurantId={r.id}
        restaurantSlug={r.slug}
        restaurantName={r.name}
        googleReviewUrl={s.reviews ? r.googleReviewUrl : null}
      />
    ) : null,
    s.reviews && r.googleReviewUrl ? (
      <ActionLinkTile
        key="review"
        href={r.googleReviewUrl}
        data-track="review_click"
        icon={<StarIcon aria-hidden />}
        label="Reviews"
        hint={r.rating ? `${r.rating.average.toFixed(1)} ★` : "Google"}
      />
    ) : null,
  ].filter(Boolean)

  const showHours = s.hours && hasAnyHours(r.hours)
  const otherBranches = s.branches ? r.branches.filter((b) => !b.isDefault) : []
  const hasInfo = Boolean(showHours || contacts.length || otherBranches.length)

  return (
    // Phones: one column (unchanged). Tablets: a wider column. Desktop: the identity card pinned on
    // the left, everything else on the right. Only md:/lg: classes differ from the phone layout.
    <article className="mx-auto min-h-dvh max-w-xl bg-surface pb-8 sm:min-h-0 sm:overflow-hidden sm:rounded-3xl sm:border md:max-w-3xl lg:max-w-6xl lg:overflow-visible">
      {/* Fixed overlay; rendered here because it needs the name. The gate script above already ran. */}
      <ScanIntro name={r.name} />
      <Tracker restaurantId={r.id} view="profile_view" />
      <CompactTitleBar name={r.name} menuHref={hasMenu ? menuHref : null} />

      <div className="safe-px space-y-4 pt-4 sm:px-6 sm:pt-6 md:px-8 md:pt-8 lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start xl:grid-cols-[26rem_minmax(0,1fr)] lg:gap-x-8 lg:gap-y-5 lg:space-y-0">
        {/* Dark identity card: cover + status + share, logo, name, meta, description, socials row.
            Desktop: spans the right column's rows and stays in view while it scrolls. */}
        <header
          id="profile-header"
          className="rise overflow-hidden rounded-3xl bg-brand-black bg-[radial-gradient(120%_60%_at_50%_100%,#1c1c1c_0%,#111111_65%)] text-white shadow-[0_18px_40px_-20px_rgb(0_0_0/0.6)] ring-1 ring-white/10 lg:sticky lg:top-6 lg:row-span-4"
        >
          <div className="relative h-48 overflow-hidden bg-brand-black sm:h-56 md:h-72 lg:h-56">
            <Cover r={r} />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-[linear-gradient(to_top,rgb(17_17_17/0.55)_0%,rgb(17_17_17/0.2)_55%,transparent_100%)]"
            />
            {/* Top scrim: keeps the pill and share button readable on bright cover photos. */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/50 to-transparent"
            />
            <div className="absolute inset-x-3 top-3 z-10 flex items-center justify-between gap-2">
              {showHours ? <CoverStatusPill hours={r.hours} timeZone={r.timezone} /> : null}
              <ShareButton
                title={r.name}
                url={`/b/${r.slug}`}
                className="pressable relative z-10 ml-auto grid size-11 shrink-0 place-items-center rounded-full bg-black/65 text-brand-lime ring-1 ring-white/20 backdrop-blur-md transition-colors hover:bg-brand-lime hover:text-brand-black"
              >
                <Share2Icon width={18} height={18} className="size-[1.125rem] shrink-0" aria-hidden />
                <span className="sr-only">Share {r.name}</span>
              </ShareButton>
            </div>
          </div>

          <div className="relative z-10 -mt-9 flex flex-col gap-3.5 px-4 pb-4">
            <div className="flex items-end gap-3.5">
              <LogoBadge r={r} />
              <div className="min-w-0 flex-1 pb-0.5">
                <h1 className="line-clamp-2 font-heading text-[1.625rem] leading-[1.1] font-bold tracking-[-0.025em] text-balance md:text-[2rem] lg:text-[1.75rem]">
                  {r.name}
                </h1>
                <MetaLine r={r} />
              </div>
            </div>
            {r.description ? (
              <p className="line-clamp-4 text-[0.8125rem] leading-[1.5] text-pretty whitespace-pre-line text-white/75">
                {r.description}
              </p>
            ) : null}
            <SocialRow r={r} />
          </div>
        </header>

        {hasMenu ? (
          <>
            <MenuHero
              timezone={r.timezone}
              menuHref={menuHref}
              thumbs={thumbs}
              dishCount={items.length}
              categoryCount={(menu?.categories ?? []).filter((c) => c.items.length > 0).length}
              className="lg:col-start-2"
            />
            <SwipeNav left={menuHref} />
          </>
        ) : null}

        {dock.length ? (
          <nav
            aria-label="Quick actions"
            className="rise [--i:2] flex justify-center rounded-2xl border bg-white px-1 py-3.5 lg:col-start-2"
          >
            {dock}
          </nav>
        ) : null}

        {offer ? (
          <LoyaltyTeaser href={`/me/card/${r.slug}`} headline={offerHeadline(offer)} className="rise [--i:3] lg:col-start-2" />
        ) : null}

        {hasMenu && featured.length ? <FeaturedMenu
            items={featured}
            menuHref={menuHref}
            categoryOf={new Map((menu?.categories ?? []).flatMap((c) => c.items.map((i) => [i.id, c.name] as const)))}
          /> : null}

        {/* Hours, contact, branches. Phones: pt-2 + the 16px gap above = the 24px this always had.
            Tablets and up: two cards side by side. */}
        {hasInfo ? (
        <div className="space-y-2.5 pt-2 md:grid md:grid-cols-2 md:items-start md:gap-2.5 md:space-y-0 lg:col-start-2 lg:grid-cols-1 lg:pt-0 xl:grid-cols-2">
        {showHours ? (
          <InfoAccordion
            icon={<ClockIcon />}
            title="Opening hours"
            summary={<TodayHours hours={r.hours} timeZone={r.timezone} />}
          >
            <HoursList hours={r.hours} timeZone={r.timezone} />
          </InfoAccordion>
        ) : null}

        {contacts.length ? (
          <InfoAccordion
            icon={<PhoneIcon />}
            title="Contact"
            summary={contacts.map((c) => c.label).join(" · ")}
          >
            <ContactList contacts={contacts} />
          </InfoAccordion>
        ) : null}

        {otherBranches.length ? (
          <InfoAccordion
            icon={<StoreIcon />}
            title="Our branches"
            summary={`${otherBranches.length} more ${otherBranches.length === 1 ? "location" : "locations"}`}
          >
            <ul className="divide-y">
              {otherBranches.map((b) => (
                <li key={b.id} className="py-3 text-sm first:pt-0 last:pb-0">
                  <p className="font-semibold">{b.name}</p>
                  {b.address || b.city ? (
                    <p className="text-muted-foreground">{[b.address, b.city].filter(Boolean).join(", ")}</p>
                  ) : null}
                  {b.phone ? (
                    <a
                      href={`tel:${b.phone}`}
                      data-track="contact_click"
                      className="inline-flex min-h-11 items-center underline-offset-4 hover:underline"
                    >
                      {formatPhoneForDisplay(b.phone)}
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          </InfoAccordion>
        ) : null}
        </div>
        ) : null}
      </div>

      <footer className="mt-8 text-center text-xs text-muted-foreground">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 hover:text-foreground">
          Powered by <Logo className="text-sm" />
        </Link>
      </footer>
    </article>
  )
}

/** "★ 5.0 (10) · Café · Islamabad" under the name; the rating part only when there are ratings. */
function MetaLine({ r }: { r: PublicRestaurant }) {
  const place = [r.category, r.city].filter(Boolean).join(" · ")
  if (!r.rating && !place) return null
  return (
    <p className="mt-1 flex min-w-0 items-center gap-1.5 text-[0.8125rem] leading-none font-medium text-white/65">
      {r.rating ? (
        <span
          role="img"
          aria-label={`Rated ${r.rating.average.toFixed(1)} out of 5 from ${r.rating.total} guest ${r.rating.total === 1 ? "rating" : "ratings"}`}
          className="inline-flex shrink-0 items-center gap-1 font-semibold text-brand-lime tabular-nums"
        >
          <span aria-hidden>★</span>
          {r.rating.average.toFixed(1)}
          <span className="font-normal text-white/50">({r.rating.total})</span>
        </span>
      ) : null}
      {r.rating && place ? (
        <span aria-hidden className="text-white/30">
          ·
        </span>
      ) : null}
      {place ? <span className="truncate">{place}</span> : null}
    </p>
  )
}

const SOCIAL_BUTTON =
  "pressable grid h-11 min-w-11 flex-1 snap-start place-items-center overflow-hidden rounded-xl bg-white/[0.07] text-white/85 ring-1 ring-white/[0.12] transition-colors hover:bg-brand-lime hover:text-brand-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-lime md:w-16 md:flex-none lg:w-auto lg:flex-1"

/**
 * All socials as equal 44px icon buttons on one line (5 fit at 320px, 6 at 390px); scrolls
 * sideways with snap only when there are more. Phone/email/website: the Contact card below.
 */
function SocialRow({ r }: { r: PublicRestaurant }) {
  const socials = r.sections.socials ? r.socials : []
  if (!socials.length) return null
  return (
    <div role="group" aria-label="Socials" className="no-scrollbar flex snap-x gap-1.5 overflow-x-auto border-t border-white/10 pt-3.5">
      {/* WhatsApp first: the one guests use most. */}
      {[...socials]
        .sort((a, b) => Number(b.platform === "whatsapp") - Number(a.platform === "whatsapp"))
        .map((x) => (
          <a
            key={x.platform}
            href={x.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={SOCIAL_LABELS[x.platform]}
            data-track="social_click"
            className={SOCIAL_BUTTON}
          >
            <SocialIcon platform={x.platform} size={18} className="size-[1.125rem] shrink-0" />
          </a>
        ))}
    </div>
  )
}

/** Items the owner marked Featured (up to 6), as a snap-scroll row of cards. */
function FeaturedMenu({
  items,
  menuHref,
  categoryOf,
}: {
  items: MenuItem[]
  menuHref: string
  categoryOf: Map<string, string>
}) {
  return (
    <section aria-labelledby="featured-heading" className="rise [--i:3] space-y-2.5 lg:col-start-2">
      <div className="flex items-center justify-between gap-2">
        <h2 id="featured-heading" className="font-heading text-[1.0625rem] font-bold tracking-[-0.015em]">
          Featured menu
        </h2>
        <Link
          href={menuHref}
          className="pressable relative hit-target inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-muted-foreground hover:text-foreground"
        >
          See all
          <ArrowRightIcon className="size-4" aria-hidden />
        </Link>
      </div>
      {/* Same card as the menu page's Featured carousel (menu-browser.tsx), as links to the menu.
          Phones: a swipe row. Tablets and up: a two-column grid, every card fully visible. */}
      <ul className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 no-scrollbar overflow-x-auto overscroll-x-contain px-5 sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:grid md:grid-cols-2 md:gap-4 md:overflow-visible md:px-0">
        {items.map((item) => (
          <li key={item.id} className="w-[78%] shrink-0 snap-start sm:w-[60%] md:w-auto">
            <Link
              href={menuHref}
              className="relative flex h-full w-full flex-col overflow-hidden rounded-2xl border bg-white text-left transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:bg-muted/60"
            >
              <span className="relative block h-32 w-full shrink-0 bg-muted">
                {item.imageUrl ? (
                  <picture className="contents">
                    <source
                      media="(max-width:639px)"
                      sizes="calc((100vw - 2.5rem) * .78)"
                      srcSet={[320, 480, 640, 960].map(
                        (w) => `${cldUrl(item.imageUrl!, { width: w, height: Math.round(w / 2.1) })} ${w}w`,
                      ).join(", ")}
                    />
                    <img
                      src={cldUrl(item.imageUrl, { width: 600, height: 320 })}
                      srcSet={`${cldUrl(item.imageUrl, { width: 600, height: 320 })} 1x, ${cldUrl(item.imageUrl, { width: 1200, height: 640 })} 2x`}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className={`size-full object-cover ${item.isAvailable ? "" : "grayscale"}`}
                    />
                  </picture>
                ) : (
                  <span className="grid size-full place-items-center">
                    <UtensilsIcon className="size-6 text-muted-foreground/60" aria-hidden />
                  </span>
                )}
                {!item.isAvailable ? (
                  <SoldOut className="absolute top-2 left-2" />
                ) : item.featuredBadge ? (
                  <span className="absolute top-2 left-2 rounded-full bg-brand-lime px-2.5 py-0.5 text-xs font-semibold text-brand-black">
                    {FEATURED_BADGE_LABELS[item.featuredBadge]}
                  </span>
                ) : null}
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
                  <Price item={item} tag />
                  <span className="truncate text-xs text-muted-foreground">{categoryOf.get(item.id)}</span>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Native <details>: keyboard and screen-reader friendly, works before hydration. */
function InfoAccordion({
  icon,
  title,
  summary,
  children,
}: {
  icon: React.ReactNode
  title: string
  summary: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <details className="reveal group rounded-2xl border bg-white">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-2xl px-4 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="shrink-0 text-muted-foreground [&_svg]:size-5">
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-semibold sm:text-sm">{title}</h2>
          <p className="truncate text-sm text-muted-foreground sm:text-xs">{summary}</p>
        </div>
        <ChevronDownIcon
          className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
          aria-hidden
        />
      </summary>
      <div className="px-4 pt-1 pb-4">{children}</div>
    </details>
  )
}

/**
 * The photo itself fades out (eased mask) into the card's #111 behind it, so cover and card read
 * as one surface with no visible edge.
 */
const COVER_FADE =
  "[mask-image:linear-gradient(to_bottom,#000_0%,#000_45%,rgb(0_0_0/0.75)_62%,rgb(0_0_0/0.35)_80%,transparent_100%)]"

function Cover({ r }: { r: PublicRestaurant }) {
  return r.coverUrl ? (
    // eslint-disable-next-line @next/next/no-img-element -- Cloudinary does resizing/format; responsive srcset below
    <img
      src={cldUrl(r.coverUrl, { width: 800, height: 400 })}
      srcSet={cldSrcSet(r.coverUrl, [480, 800, 1200, 1600], 0.5)}
      sizes="(min-width: 1280px) 416px, (min-width: 1024px) 352px, (min-width: 768px) 704px, (min-width: 640px) 576px, 100vw"
      alt=""
      fetchPriority="high"
      className={`settle size-full object-cover contrast-[1.04] saturate-[1.05] ${COVER_FADE}`}
    />
  ) : (
    // No cover photo yet: a branded backdrop instead of an empty block.
    <div
      className={`size-full bg-[radial-gradient(circle_at_15%_85%,#c7f36b_0,transparent_45%),radial-gradient(circle_at_88%_15%,#9fd13f_0,transparent_40%),linear-gradient(140deg,#3a3d36,#111)] ${COVER_FADE}`}
    />
  )
}

/** 64px logo overlapping the cover. */
function LogoBadge({ r }: { r: PublicRestaurant }) {
  return (
    <div className="pop size-16 shrink-0 overflow-hidden rounded-2xl bg-brand-lime ring-[3px] ring-brand-black">
      {r.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- Cloudinary-optimised logo
        <img
          src={cldUrl(r.logoUrl, { width: 128, height: 128 })}
          alt={`${r.name} logo`}
          width={64}
          height={64}
          className="size-full bg-white object-cover"
        />
      ) : (
        <span className="grid size-full place-items-center font-heading text-xl font-extrabold tracking-tight text-brand-black">
          {initials(r.name)}
        </span>
      )}
    </div>
  )
}

/** "CAFE BAKLAVA" → "CB"; "Kolachi" → "K". */
function initials(name: string) {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => /[\p{L}\p{N}]/u.test(w))
  return (
    words
      .slice(0, 2)
      .map((w) => w.charAt(0).toUpperCase())
      .join("") || "?"
  )
}

function ProfileSkeleton() {
  return (
    <div className="mx-auto max-w-xl sm:overflow-hidden sm:rounded-3xl sm:border md:max-w-3xl lg:max-w-6xl" aria-busy="true" aria-label="Loading">
      <div className="flex flex-col gap-4 px-5 pt-4 pb-10">
        <Skeleton className="h-96 w-full rounded-3xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
      </div>
    </div>
  )
}
