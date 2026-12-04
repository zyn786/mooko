import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import {
  ArrowRightIcon,
  ChevronDownIcon,
  ClockIcon,
  GlobeIcon,
  MailIcon,
  MapPinIcon,
  NavigationIcon,
  PhoneIcon,
  StarIcon,
  StoreIcon,
} from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { Skeleton } from "@/components/ui/skeleton"
import { Tracker } from "@/features/engagement/components/tracker"
import { FeedbackSheet } from "@/features/feedback/components/feedback-sheet"
import { FeaturedStrip } from "@/features/menu/components/public/featured-strip"
import { getPublicMenu } from "@/features/menu/queries"
import { HoursList, OpenBadge, TodayHours } from "@/features/public-page/components/open-status"
import { CompactTitleBar } from "@/features/public-page/components/compact-title-bar"
import { SocialIcon } from "@/features/public-page/components/social-icon"
import { SwipeNav } from "@/features/public-page/components/swipe-nav"
import { WifiButton } from "@/features/public-page/components/wifi-button"
import { hasAnyHours } from "@/features/public-page/hours"
import { getPublicRestaurant, requirePublicRestaurant, type PublicRestaurant } from "@/features/public-page/queries"
import { SOCIAL_LABELS } from "@/features/public-page/schemas"
import { cldSrcSet, cldUrl } from "@/lib/cloudinary-url"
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
    openGraph: { title: r.name, description, type: "website", images: image ? [{ url: image, width: 1200, height: 630 }] : [] },
  }
}

export default function RestaurantPage({ params }: PageProps<"/b/[slug]">) {
  return (
    <main className="min-h-dvh bg-background sm:py-6">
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
  const featured = (menu?.categories.flatMap((c) => c.items) ?? []).filter((i) => i.isFeatured).slice(0, 10)
  const whatsapp = s.socials ? r.socials.find((x) => x.platform === "whatsapp") : undefined
  const otherSocials = s.socials ? r.socials.filter((x) => x.platform !== "whatsapp") : []
  const mapsUrl =
    r.googleMapsUrl ??
    (r.address
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([r.name, r.address, r.city].filter(Boolean).join(", "))}`
      : null)

  const tiles = [
    s.wifi && r.hasWifi ? <WifiButton key="wifi" restaurantId={r.id} /> : null,
    s.feedback ? (
      <FeedbackSheet
        key="feedback"
        restaurantId={r.id}
        restaurantSlug={r.slug}
        restaurantName={r.name}
        googleReviewUrl={s.reviews ? r.googleReviewUrl : null}
      />
    ) : null,
  ].filter(Boolean)

  const contactLinks = s.contact
    ? [
        r.phone ? { href: `tel:${r.phone}`, icon: <PhoneIcon />, label: formatPhoneForDisplay(r.phone) } : null,
        whatsapp ? { href: whatsapp.url, icon: <SocialIcon platform="whatsapp" className="size-4" />, label: "WhatsApp" } : null,
        r.email ? { href: `mailto:${r.email}`, icon: <MailIcon />, label: r.email } : null,
      ].filter((x): x is NonNullable<typeof x> => x !== null)
    : []
  const location = [r.address, r.city].filter(Boolean).join(", ")
  const showLocation = s.contact && (location || mapsUrl || contactLinks.length)
  const showHours = s.hours && hasAnyHours(r.hours)
  const otherBranches = s.branches ? r.branches.filter((b) => !b.isDefault) : []
  const website = s.contact && r.website ? r.website : null
  const showConnect = otherSocials.length > 0 || website

  return (
    <article className="mx-auto min-h-dvh max-w-xl bg-background pb-8 sm:min-h-0 sm:overflow-hidden sm:rounded-3xl sm:border">
      <Tracker restaurantId={r.id} view="profile_view" />
      <Hero r={r} />

      <CompactTitleBar name={r.name} menuHref={hasMenu ? `/b/${r.slug}/menu` : null} />
      <header id="profile-header" className="safe-px relative z-10 -mt-10 flex flex-col items-center text-center sm:px-6">
        <LogoBadge r={r} />
        <h1 className="rise mt-3 text-[1.75rem] leading-[1.1] font-extrabold tracking-[-0.025em] text-balance sm:text-3xl [--i:1]">
          {r.name}
        </h1>
        {r.category || r.city ? (
          <p className="rise mt-1 text-sm text-muted-foreground [--i:1]">{[r.category, r.city].filter(Boolean).join(" · ")}</p>
        ) : null}
        {s.hours || r.rating ? (
          <div className="rise mt-2 flex flex-wrap items-center justify-center gap-2 [--i:2]">
            {s.hours ? <OpenBadge hours={r.hours} timeZone={r.timezone} /> : null}
            {r.rating ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-semibold shadow-[0_1px_2px_rgb(0_0_0/0.05)] ring-1 ring-black/[0.06]">
                <StarIcon className="size-3.5 fill-amber-400 stroke-amber-500" aria-hidden />
                <span>
                  {r.rating.average.toFixed(1)}
                  <span className="sr-only"> out of 5</span>
                </span>
                <span className="font-medium text-muted-foreground">
                  · {r.rating.total.toLocaleString("en-PK")} guest {r.rating.total === 1 ? "rating" : "ratings"}
                </span>
              </span>
            ) : null}
          </div>
        ) : null}
        {r.description ? (
          <p className="rise mt-3 max-w-sm text-[0.9375rem] leading-relaxed text-pretty whitespace-pre-line text-foreground/75 [--i:3]">
            {r.description}
          </p>
        ) : null}
        {hasMenu ? (
          <Link
            href={`/b/${r.slug}/menu`}
            className="rise mt-5 flex h-[3.25rem] w-full [--i:4] items-center justify-between rounded-2xl bg-brand-black px-5 text-white pressable shadow-[0_6px_20px_rgb(17_17_17/0.18)] hover:bg-brand-black/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span className="font-heading text-lg font-semibold">View menu</span>
            <span aria-hidden className="grid size-8 place-items-center rounded-full bg-white/20">
              <ArrowRightIcon className="size-5" />
            </span>
          </Link>
        ) : null}
        {hasMenu || s.game ? (
          <>
            <SwipeNav left={hasMenu ? `/b/${r.slug}/menu` : undefined} right={s.game ? `/b/${r.slug}/play` : undefined} />
            <p aria-hidden className="rise mt-2 hidden text-xs text-muted-foreground [--i:5] [@media(pointer:coarse)]:block">
              {hasMenu && s.game
                ? "Swipe left for the menu · right to play a game"
                : hasMenu
                  ? "Tip: swipe left for the menu"
                  : "Tip: swipe right to play a game"}
            </p>
          </>
        ) : null}
      </header>

      <div className="safe-px mt-4 space-y-3 sm:px-6">
        {tiles.length ? (
          <nav
            aria-label="Quick actions"
            className={`rise [--i:5] ${tiles.length === 1 ? "grid grid-cols-1" : "grid grid-cols-2 gap-3"}`}
          >
            {tiles}
          </nav>
        ) : null}

        {s.reviews && r.googleReviewUrl ? (
          <a
            href={r.googleReviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-track="review_click"
            className="rise flex h-12 [--i:6] w-full items-center justify-center gap-2 rounded-2xl bg-white text-sm font-semibold pressable shadow-[0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-black/[0.06] hover:bg-white/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <StarIcon className="size-5 fill-amber-400 stroke-amber-500" aria-hidden /> Review us on Google
          </a>
        ) : null}
      </div>

      {featured.length ? (
        <section aria-label="Featured" className="reveal safe-px mt-6 sm:px-6">
          <h2 className="mb-3 text-lg font-bold">Featured</h2>
          <FeaturedStrip items={featured} />
        </section>
      ) : null}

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

        {showLocation ? (
          <InfoAccordion icon={<MapPinIcon />} title="Location & contact" summary={r.city ?? r.address ?? "Get in touch"}>
            <div className="space-y-3">
              {location ? <p className="text-sm leading-relaxed text-muted-foreground">{location}</p> : null}
              {contactLinks.length ? (
                <ul>
                  {contactLinks.map((c) => (
                    <li key={c.href}>
                      <a
                        href={c.href}
                        data-track="contact_click"
                        {...(c.href.startsWith("https://") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        className="flex min-h-11 items-center gap-3 text-sm font-medium underline-offset-4 hover:underline [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground"
                      >
                        {c.icon}
                        <span className="min-w-0 break-all">{c.label}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
              {mapsUrl ? (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-track="directions_click"
                  className="pressable flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-muted text-sm font-semibold hover:bg-muted/70"
                >
                  <NavigationIcon className="size-4" aria-hidden /> Get directions
                </a>
              ) : null}
            </div>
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

        {showConnect ? (
          <section
            aria-label="Connect"
            className="reveal rounded-2xl bg-white p-4 shadow-[0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-black/[0.04]"
          >
            <h2 className="text-sm font-semibold">Connect &amp; social</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">Follow {r.name} for news and offers.</p>
            <ul className="no-scrollbar -mx-1 mt-3 flex justify-between gap-1 overflow-x-auto px-1">
              {otherSocials.map((x, i) => (
                <li key={x.platform}>
                  <SocialLink href={x.url} label={SOCIAL_LABELS[x.platform]} track="social_click" index={i}>
                    <SocialIcon platform={x.platform} className="size-[1.125rem]" />
                  </SocialLink>
                </li>
              ))}
              {website ? (
                <li>
                  <SocialLink href={website} label="Website" track="contact_click" index={otherSocials.length}>
                    <GlobeIcon className="size-[1.125rem]" aria-hidden />
                  </SocialLink>
                </li>
              ) : null}
            </ul>
          </section>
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
    <details className="reveal group rounded-2xl bg-white shadow-[0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-black/[0.04]">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-2xl px-4 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="shrink-0 text-muted-foreground [&_svg]:size-5">
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-semibold">{title}</h2>
          <p className="truncate text-xs text-muted-foreground">{summary}</p>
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

function SocialLink({
  href,
  label,
  track,
  index,
  children,
}: {
  href: string
  label: string
  track: string
  index: number
  children: React.ReactNode
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      data-track={track}
      className="group pressable flex w-14 shrink-0 flex-col items-center gap-1 rounded-2xl py-1 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {/* Brand: lime circle, black glyph. */}
      <span
        className="pop grid size-11 place-items-center rounded-full bg-brand-lime text-brand-black shadow-[0_3px_10px_rgb(199_243_107/0.5)] ring-1 ring-black/[0.04] transition-transform duration-300 ease-(--ease-ios) group-hover:-translate-y-0.5"
        style={{ "--i": index } as React.CSSProperties}
      >
        {children}
      </span>
      <span className="w-full truncate text-[0.6875rem] font-semibold text-foreground/75">{label}</span>
    </a>
  )
}

function Hero({ r }: { r: PublicRestaurant }) {
  return (
    <div className="relative h-56 overflow-hidden rounded-b-[28px] bg-brand-black sm:h-64">
      {r.coverUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- Cloudinary does resizing/format; responsive srcset below
        <img
          src={cldUrl(r.coverUrl, { width: 800, height: 400 })}
          srcSet={cldSrcSet(r.coverUrl, [480, 800, 1200], 0.5)}
          sizes="(min-width: 640px) 576px, 100vw"
          alt=""
          fetchPriority="high"
          className="settle size-full object-cover"
        />
      ) : (
        // No cover photo yet: a branded backdrop instead of an empty block.
        <div className="size-full bg-[radial-gradient(circle_at_15%_85%,#c7f36b_0,transparent_45%),radial-gradient(circle_at_88%_15%,#9fd13f_0,transparent_40%),linear-gradient(140deg,#3a3d36,#111)]" />
      )}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/15"
      />
    </div>
  )
}

function LogoBadge({ r }: { r: PublicRestaurant }) {
  return (
    <div className="pop size-20 overflow-hidden rounded-[1.4rem] border-[3px] border-white bg-brand-lime shadow-[0_8px_24px_rgb(17_17_17/0.18)]">
      {r.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- Cloudinary-optimised logo
        <img
          src={cldUrl(r.logoUrl, { width: 160, height: 160 })}
          alt={`${r.name} logo`}
          width={80}
          height={80}
          className="size-full bg-white object-cover"
        />
      ) : (
        <span className="grid size-full place-items-center font-heading text-2xl font-extrabold tracking-tight text-brand-black">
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
      <Skeleton className="h-56 w-full rounded-none rounded-b-[28px] sm:h-64" />
      <div className="flex flex-col items-center gap-3 px-5 pb-10">
        <Skeleton className="-mt-10 size-20 rounded-2xl" />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-13 w-full rounded-2xl" />
        <div className="grid w-full grid-cols-2 gap-3">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
      </div>
    </div>
  )
}
