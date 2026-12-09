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
import { FEATURED_BADGE_LABELS, MAX_FEATURED } from "@/features/menu/featured"
import { getPublicMenu, type MenuItem } from "@/features/menu/queries"
import { CoverStatusPill, HoursList, TodayHours } from "@/features/public-page/components/open-status"
import { ActionLinkTile } from "@/features/public-page/components/action-tile"
import { CompactTitleBar } from "@/features/public-page/components/compact-title-bar"
import { DirectionsSheet } from "@/features/public-page/components/directions-sheet"
import { ShareButton } from "@/features/public-page/components/share-button"
import { SocialIcon } from "@/features/public-page/components/social-icon"
import { SwipeNav } from "@/features/public-page/components/swipe-nav"
import { WifiButton } from "@/features/public-page/components/wifi-button"
import { hasAnyHours } from "@/features/public-page/hours"
import { getPublicRestaurant, requirePublicRestaurant, type PublicRestaurant } from "@/features/public-page/queries"
import { SOCIAL_LABELS } from "@/features/public-page/schemas"
import { cldSrcSet, cldUrl } from "@/lib/cloudinary-url"
import { formatMoney } from "@/lib/money"
import { formatPhoneForDisplay } from "@/lib/phone"

export async function generateMetadata({ params }: PageProps<"/b/[slug]">): Promise<Metadata> {
  const { slug } = await params
  const state = await getPublicRestaurant(slug.toLowerCase())
  if (state.kind !== "active") return { title: "Mooko", robots: { index: false } }
  const r = state.restaurant
  const description = r.description?.slice(0, 160) ?? `${r.name}${r.city ? ` in ${r.city}` : ""} — menu, Wi-Fi and more on Mooko.`
  const image = r.coverUrl ? cldUrl(r.coverUrl, { width: 1200, height: 630 }) : undefined
  return {
    title: r.name,
    description,
    alternates: { canonical: `/b/${r.slug}` },
    // No cover photo: leave `images` out so the default Mooko share image is used.
    openGraph: {
      title: r.name,
      description,
      type: "website",
      ...(image ? { images: [{ url: image, width: 1200, height: 630 }] } : {}),
    },
    twitter: { card: "summary_large_image", title: r.name, description },
  }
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
  const hasMenu = Boolean(menu?.categories.some((c) => c.items.length > 0))
  const menuHref = `/b/${r.slug}/menu`
  const items = menu?.categories.flatMap((c) => c.items) ?? []
  const featured = items.filter((i) => i.isFeatured).slice(0, MAX_FEATURED)
  const mapsUrl =
    r.googleMapsUrl ??
    (r.address
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([r.name, r.address, r.city].filter(Boolean).join(", "))}`
      : null)

  // Directions & contact sheet: address, maps, phone / WhatsApp / email.
  const contacts = s.contact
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
  const showLocation = Boolean(s.contact && (location || mapsUrl || contacts.length))

  // Up to 3 real dish photos for the menu card: featured first, then any item with a photo.
  const thumbs = [...new Set([...featured, ...items].map((i) => i.imageUrl).filter((u): u is string => Boolean(u)))]
    .slice(0, 3)
    .map((url) => cldUrl(url, { width: 56, height: 56 }))

  // Dock: always this order (Wi-Fi, Map, Feedback, Reviews); a missing one is left out.
  const dock = [
    s.wifi && r.hasWifi ? <WifiButton key="wifi" restaurantId={r.id} networkName={r.wifiName} /> : null,
    showLocation ? (
      <DirectionsSheet
        key="directions"
        address={location || null}
        hint={r.address ?? r.city ?? "Call or message us"}
        mapsUrl={mapsUrl}
        contacts={contacts}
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
        hint={r.rating ? `${r.rating.average.toFixed(1)} ★ from guests` : "Google review"}
      />
    ) : null,
  ].filter(Boolean)

  const showHours = s.hours && hasAnyHours(r.hours)
  const otherBranches = s.branches ? r.branches.filter((b) => !b.isDefault) : []

  return (
    <article className="mx-auto min-h-dvh max-w-xl bg-surface pb-8 sm:min-h-0 sm:overflow-hidden sm:rounded-3xl sm:border">
      {/* Fixed overlay; rendered here because it needs the name. The gate script above already ran. */}
      <ScanIntro name={r.name} />
      <Tracker restaurantId={r.id} view="profile_view" />
      <CompactTitleBar name={r.name} menuHref={hasMenu ? menuHref : null} />

      <div className="safe-px space-y-4 pt-4 sm:px-6 sm:pt-6">
        {/* Dark identity card: cover + status + share, logo, name, meta, description, socials row. */}
        <header
          id="profile-header"
          className="rise overflow-hidden rounded-3xl bg-brand-black bg-[radial-gradient(120%_60%_at_50%_100%,#1c1c1c_0%,#111111_65%)] text-white shadow-[0_18px_40px_-20px_rgb(0_0_0/0.6)] ring-1 ring-white/10"
        >
          <div className="relative h-48 overflow-hidden bg-brand-black sm:h-56">
            <Cover r={r} />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-brand-black via-brand-black/70 to-transparent"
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
                <h1 className="line-clamp-2 font-heading text-[1.625rem] leading-[1.1] font-bold tracking-[-0.025em] text-balance">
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
            <MenuHero timezone={r.timezone} menuHref={menuHref} thumbs={thumbs} />
            <SwipeNav left={menuHref} />
          </>
        ) : null}

        {dock.length ? (
          <nav
            aria-label="Quick actions"
            className="rise [--i:2] flex justify-center rounded-2xl border bg-white px-1 py-3.5"
          >
            {dock}
          </nav>
        ) : null}

        {hasMenu && featured.length ? <FeaturedMenu items={featured} menuHref={menuHref} /> : null}
      </div>

      <div className="safe-px mt-6 space-y-2.5 sm:px-6">
        {showHours ? (
          <InfoAccordion
            icon={<ClockIcon />}
            title="Opening hours"
            summary={<TodayHours hours={r.hours} timeZone={r.timezone} />}
          >
            <HoursList hours={r.hours} timeZone={r.timezone} />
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
  "pressable grid h-11 min-w-11 flex-1 snap-start place-items-center overflow-hidden rounded-xl bg-white/[0.07] text-white/85 ring-1 ring-white/[0.12] transition-colors hover:bg-brand-lime hover:text-brand-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-lime"

/**
 * All socials + Call as equal 44px icon buttons on one line (5 fit at 320px, 6 at 390px);
 * scrolls sideways with snap only when there are more.
 */
function SocialRow({ r }: { r: PublicRestaurant }) {
  const socials = r.sections.socials ? r.socials : []
  const phone = r.sections.contact ? r.phone : null
  if (!socials.length && !phone) return null
  return (
    <div
      role="group"
      aria-label="Socials and contact"
      className="no-scrollbar flex snap-x gap-1.5 overflow-x-auto border-t border-white/10 pt-3.5"
    >
      {socials.map((x) => (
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
      {phone ? (
        <a href={`tel:${phone}`} aria-label="Call" data-track="contact_click" className={SOCIAL_BUTTON}>
          <PhoneIcon width={18} height={18} className="size-[1.125rem] shrink-0" aria-hidden />
        </a>
      ) : null}
    </div>
  )
}

/** Items the owner marked Featured (up to 6), as a snap-scroll row of cards. */
function FeaturedMenu({ items, menuHref }: { items: MenuItem[]; menuHref: string }) {
  return (
    <section aria-labelledby="featured-heading" className="rise [--i:3] space-y-2.5">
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
      <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-2 overflow-x-auto scroll-smooth px-5 pb-1 sm:-mx-6 sm:scroll-px-6 sm:px-6">
        {items.map((item) => (
          <Link
            key={item.id}
            href={menuHref}
            className="group pressable w-[72%] max-w-[16rem] shrink-0 snap-start overflow-hidden rounded-2xl border bg-white"
          >
            <div className="relative aspect-[16/10] overflow-hidden bg-muted">
              {item.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- Cloudinary does resizing/format
                <img
                  src={cldUrl(item.imageUrl, { width: 480, height: 300 })}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="size-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
                />
              ) : (
                <span aria-hidden className="grid size-full place-items-center text-muted-foreground">
                  <UtensilsIcon className="size-7" />
                </span>
              )}
              {item.featuredBadge ? (
                <span className="absolute top-2.5 left-2.5 rounded-full bg-brand-lime px-2.5 py-1 text-[0.6875rem] leading-none font-bold text-brand-black shadow-sm">
                  {FEATURED_BADGE_LABELS[item.featuredBadge]}
                </span>
              ) : null}
            </div>
            <div className="flex flex-col gap-2 p-3.5">
              <div className="min-w-0">
                <p className="truncate font-heading text-[1.0625rem] leading-snug font-semibold">{item.name}</p>
                {item.description ? (
                  <p className="truncate text-[13px] text-muted-foreground">{item.description}</p>
                ) : null}
              </div>
              <span className="w-fit rounded-full bg-brand-black px-2.5 py-1 font-heading text-xs leading-none font-bold text-brand-lime tabular-nums">
                {formatMoney(item.priceMinor, item.currency)}
              </span>
            </div>
          </Link>
        ))}
      </div>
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

function Cover({ r }: { r: PublicRestaurant }) {
  return r.coverUrl ? (
    // eslint-disable-next-line @next/next/no-img-element -- Cloudinary does resizing/format; responsive srcset below
    <img
      src={cldUrl(r.coverUrl, { width: 800, height: 400 })}
      srcSet={cldSrcSet(r.coverUrl, [480, 800, 1200], 0.5)}
      sizes="(min-width: 640px) 576px, 100vw"
      alt=""
      fetchPriority="high"
      className="settle size-full object-cover brightness-110 contrast-[1.04]"
    />
  ) : (
    // No cover photo yet: a branded backdrop instead of an empty block.
    <div className="size-full bg-[radial-gradient(circle_at_15%_85%,#c7f36b_0,transparent_45%),radial-gradient(circle_at_88%_15%,#9fd13f_0,transparent_40%),linear-gradient(140deg,#3a3d36,#111)]" />
  )
}

/** 64px logo overlapping the cover, lime glow ring. */
function LogoBadge({ r }: { r: PublicRestaurant }) {
  return (
    <div className="pop size-16 shrink-0 overflow-hidden rounded-2xl bg-brand-lime shadow-[0_0_0_7px_rgb(199_243_107/0.14)] ring-[3px] ring-brand-black">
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
    <div className="mx-auto max-w-xl sm:overflow-hidden sm:rounded-3xl sm:border" aria-busy="true" aria-label="Loading">
      <div className="flex flex-col gap-4 px-5 pt-4 pb-10">
        <Skeleton className="h-96 w-full rounded-3xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
      </div>
    </div>
  )
}
