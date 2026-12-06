import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { ArrowRightIcon, ChevronDownIcon, ClockIcon, Share2Icon, StarIcon, StoreIcon, UtensilsIcon } from "lucide-react"
import { cn } from "cn"
import { Logo } from "@/components/brand/logo"
import { Skeleton } from "@/components/ui/skeleton"
import { Tracker } from "@/features/engagement/components/tracker"
import { FeedbackSheet } from "@/features/feedback/components/feedback-sheet"
import { getPublicMenu } from "@/features/menu/queries"
import { HoursList, OpenBadge, OpenStatusText, TodayHours } from "@/features/public-page/components/open-status"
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
  // All socials, WhatsApp included, go in the Socials row.
  const socials = s.socials ? r.socials : []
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

  const items = menu?.categories.flatMap((c) => c.items) ?? []
  // Up to 3 real dish photos for the menu button: featured first, then any item with a photo.
  const dishPhotos = [...new Set([...featured, ...items].map((i) => i.imageUrl).filter((u): u is string => Boolean(u)))].slice(
    0,
    3,
  )
  const menuHint = (menu?.categories ?? [])
    .filter((c) => c.items.length > 0)
    .slice(0, 3)
    .map((c) => c.name)
    .join(", ")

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
    s.reviews && r.googleReviewUrl ? (
      <ActionLinkTile
        key="review"
        href={r.googleReviewUrl}
        data-track="review_click"
        icon={<StarIcon />}
        label="Google review"
        hint={r.rating ? `${r.rating.average.toFixed(1)} ★ from guests` : undefined}
      />
    ) : null,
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
  ].filter(Boolean)

  const showHours = s.hours && hasAnyHours(r.hours)
  const otherBranches = s.branches ? r.branches.filter((b) => !b.isDefault) : []

  return (
    <article className="mx-auto min-h-dvh max-w-xl bg-background pb-8 sm:min-h-0 sm:overflow-hidden sm:rounded-3xl sm:border">
      <Tracker restaurantId={r.id} view="profile_view" />
      <CompactTitleBar name={r.name} menuHref={hasMenu ? `/b/${r.slug}/menu` : null} />

      <div className="safe-px space-y-4 pt-4 sm:px-6 sm:pt-6">
        {/* Hero card: cover, logo overlapping it, rating + open status, name, description. */}
        <header
          id="profile-header"
          className="rise overflow-hidden rounded-3xl bg-white shadow-[0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-black/[0.06]"
        >
          <div className="relative">
            <Hero r={r} />
            <ShareButton
              title={r.name}
              url={`/b/${r.slug}`}
              className="absolute top-3 right-3 grid size-11 place-items-center rounded-full bg-brand-black/85 text-brand-lime ring-1 ring-white/15 backdrop-blur-md transition-colors hover:bg-brand-black [&_svg]:size-[1.125rem]"
            >
              <Share2Icon aria-hidden />
              <span className="sr-only">Share {r.name}</span>
            </ShareButton>
          </div>
          <div className="relative px-4 pb-5">
            <div className="-mt-9 flex items-end justify-between gap-3">
              <LogoBadge r={r} />
              {/* Phones: the open status sits in the space beside the logo (it appears after
                  hydration, so nothing below it moves). */}
              {s.hours && hasAnyHours(r.hours) ? (
                <div className="pb-1 sm:hidden">
                  <OpenStatusText hours={r.hours} timeZone={r.timezone} pill />
                </div>
              ) : null}
              {/* Rating + status badges on the cover edge from 640px. */}
              {s.hours || r.rating ? (
                <div className="flex flex-wrap items-center justify-end gap-1.5 pb-1 max-sm:hidden">
                  {r.rating ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold tabular-nums ring-1 ring-black/[0.05] ring-inset">
                      <StarIcon className="size-3.5 fill-amber-400 stroke-amber-500" aria-hidden />
                      {r.rating.average.toFixed(1)}
                      <span className="sr-only">
                        {" "}
                        out of 5, {r.rating.total} guest {r.rating.total === 1 ? "rating" : "ratings"}
                      </span>
                    </span>
                  ) : null}
                  {s.hours ? <OpenBadge hours={r.hours} timeZone={r.timezone} /> : null}
                </div>
              ) : null}
            </div>
            <h1 className="mt-3 text-[1.75rem] leading-[1.1] font-extrabold tracking-[-0.025em] text-balance sm:text-3xl">
              {r.name}
            </h1>
            <MetaLine r={r} />
            {r.description ? (
              <p className="mt-3 text-[0.9375rem] leading-relaxed text-pretty whitespace-pre-line text-muted-foreground sm:text-base">
                {r.description}
              </p>
            ) : null}
          </div>
        </header>

        {hasMenu ? (
          <>
            <Link
              href={`/b/${r.slug}/menu`}
              className="rise group flex min-h-[4.25rem] w-full [--i:1] items-center justify-between gap-3 rounded-2xl bg-brand-lime px-4 py-3 text-brand-black pressable ring-1 ring-black/10 ring-inset hover:bg-brand-lime-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <span className="flex min-w-0 items-center gap-3">
                <span
                  aria-hidden
                  className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-black text-brand-lime"
                >
                  <UtensilsIcon className="size-5" />
                </span>
                <span className="min-w-0">
                  <span className="block font-heading text-base leading-tight font-bold">View menu</span>
                  {menuHint ? <span className="block truncate text-xs text-brand-black/70">{menuHint}</span> : null}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-2" aria-hidden>
                {dishPhotos.length ? (
                  <span className="flex -space-x-2 max-[359px]:hidden">
                    {dishPhotos.map((url) => (
                      // eslint-disable-next-line @next/next/no-img-element -- Cloudinary thumbnail
                      <img
                        key={url}
                        src={cldUrl(url, { width: 56, height: 56 })}
                        alt=""
                        width={28}
                        height={28}
                        className="size-7 rounded-full border-2 border-brand-lime bg-white object-cover"
                      />
                    ))}
                  </span>
                ) : null}
                <ArrowRightIcon className="size-5 transition-transform duration-200" />
              </span>
            </Link>
            <SwipeNav left={`/b/${r.slug}/menu`} />
          </>
        ) : null}

        {tiles.length ? (
          // 2-up; an odd last tile spans both columns.
          <nav
            aria-label="Quick actions"
            className={cn("rise [--i:2] grid gap-3", tiles.length > 1 && "grid-cols-2 [&>*:last-child:nth-child(odd)]:col-span-2")}
          >
            {tiles}
          </nav>
        ) : null}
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

        {/* Location & contact now live in the Directions sheet (quick actions). */}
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

        {/* Socials only: phone, email and website are in the Directions & contact sheet; Share is on the cover. */}
        {socials.length ? (
          <section aria-label="Socials" className="reveal pt-2">
            <h2 className="mb-2.5 px-1 text-[0.8125rem] font-semibold text-muted-foreground">Socials</h2>
            {/* 3 columns on the narrowest phones so 13px labels ("Instagram") aren't cut off. */}
            <ul className="grid grid-cols-3 gap-x-2 min-[360px]:grid-cols-4 gap-y-4 rounded-3xl bg-white px-3 py-4 shadow-[0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-black/[0.05]">
              {socials.map((x, i) => (
                <li key={x.platform}>
                  <SocialLink href={x.url} label={SOCIAL_LABELS[x.platform]} track="social_click" index={i}>
                    <SocialIcon platform={x.platform} className="size-5" />
                  </SocialLink>
                </li>
              ))}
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

const DOT = <span className="text-muted-foreground"> · </span>

/**
 * One line under the name. Phones: "★ 4.7 · Café · Lahore · Open until 11 PM" (rating and open
 * status replace the badges on the cover edge). From 640px: "Café · Lahore", badges stay.
 */
function MetaLine({ r }: { r: PublicRestaurant }) {
  const place = [r.category, r.city].filter(Boolean)
  // Phones: "★ 5.0 (9) · Café · Islamabad" under the name; the open status is a pill beside the
  // logo. From 640px the cover-edge badges carry rating and status.
  if (!r.rating && !place.length) return null
  return (
    <p className="mt-1.5 text-[0.9375rem] leading-snug text-pretty sm:text-sm">
      {r.rating ? (
        <span className="sm:hidden">
          {/* Plain inline text (no flex), so it reads and copies as one line: "5.0 (9)". */}
          <span
            role="img"
            aria-label={`Rated ${r.rating.average.toFixed(1)} out of 5 from ${r.rating.total} guest ${r.rating.total === 1 ? "rating" : "ratings"}`}
            className="whitespace-nowrap tabular-nums"
          >
            <StarIcon className="mr-1 inline-block size-4 fill-amber-400 stroke-amber-500 align-[-0.1875em]" aria-hidden />
            <span className="font-semibold">{r.rating.average.toFixed(1)}</span>{" "}
            <span className="text-muted-foreground">({r.rating.total})</span>
          </span>
          {place.length ? DOT : null}
        </span>
      ) : null}
      {r.category ? <span className="font-medium">{r.category}</span> : null}
      {r.category && r.city ? DOT : null}
      {r.city ? <span className="text-muted-foreground">{r.city}</span> : null}
    </p>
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
  const external = href.startsWith("http")
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      data-track={track}
      className={SOCIAL_ITEM}
    >
      <span className={cn(SOCIAL_CIRCLE, "pop")} style={{ "--i": index } as React.CSSProperties}>
        {children}
      </span>
      <span className={SOCIAL_LABEL}>{label}</span>
    </a>
  )
}

const SOCIAL_ITEM =
  "group pressable flex min-w-0 flex-col items-center gap-1.5 rounded-2xl py-1 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
/** Brand: black circle, lime glyph; turns lime on hover. */
const SOCIAL_CIRCLE =
  "grid size-12 place-items-center rounded-full bg-brand-black text-brand-lime transition-[background-color,color,transform] duration-200 group-hover:bg-brand-lime group-hover:text-brand-black"
const SOCIAL_LABEL = "w-full truncate text-[0.8125rem] font-semibold text-foreground/80"

function Hero({ r }: { r: PublicRestaurant }) {
  return (
    <div className="relative h-48 overflow-hidden bg-brand-black sm:h-56">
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
    <div className="pop relative size-[4.5rem] shrink-0 overflow-hidden rounded-2xl border-[3px] border-white bg-brand-lime shadow-[0_6px_18px_rgb(17_17_17/0.16)]">
      {r.logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- Cloudinary-optimised logo
        <img
          src={cldUrl(r.logoUrl, { width: 144, height: 144 })}
          alt={`${r.name} logo`}
          width={72}
          height={72}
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
      <div className="flex flex-col gap-3 px-4 pt-4 pb-10">
        <Skeleton className="h-72 w-full rounded-3xl" />
        <Skeleton className="h-17 w-full rounded-2xl" />
        <div className="grid w-full grid-cols-2 gap-3">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
      </div>
    </div>
  )
}
