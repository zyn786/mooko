import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import {
  GlobeIcon,
  MailIcon,
  MapPinIcon,
  MessageSquareHeartIcon,
  NavigationIcon,
  PhoneIcon,
  StarIcon,
  UtensilsIcon,
} from "lucide-react"
import { Tracker } from "@/features/engagement/components/tracker"
import { getPublicMenu } from "@/features/menu/queries"
import { Logo } from "@/components/brand/logo"
import { Skeleton } from "@/components/ui/skeleton"
import { ActionLink } from "@/features/public-page/components/action-tile"
import { HoursList, OpenBadge } from "@/features/public-page/components/open-status"
import { SocialIcon } from "@/features/public-page/components/social-icon"
import { WifiButton } from "@/features/public-page/components/wifi-button"
import { hasAnyHours } from "@/features/public-page/hours"
import { getPublicRestaurant, type PublicRestaurant } from "@/features/public-page/queries"
import { SOCIAL_LABELS } from "@/features/public-page/schemas"
import { cldSrcSet, cldUrl } from "@/lib/cloudinary-url"
import { formatPhoneForDisplay } from "@/lib/phone"

export async function generateMetadata({ params }: PageProps<"/b/[slug]">): Promise<Metadata> {
  const { slug } = await params
  const r = await getPublicRestaurant(slug.toLowerCase())
  if (!r) return { title: "Restaurant not found", robots: { index: false } }
  const description =
    r.description?.slice(0, 160) ?? `${r.name}${r.city ? ` in ${r.city}` : ""} — menu, Wi-Fi and more on Mooko.`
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
  const r = await getPublicRestaurant(slug.toLowerCase())
  if (!r) notFound()

  const s = r.sections
  const menu = s.menu ? await getPublicMenu(r.id) : null
  const hasMenu = Boolean(menu && menu.categories.length > 0)
  const whatsapp = r.socials.find((x) => x.platform === "whatsapp")
  const otherSocials = r.socials.filter((x) => x.platform !== "whatsapp")
  const directions =
    r.googleMapsUrl ??
    (r.address
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([r.name, r.address, r.city].filter(Boolean).join(", "))}`
      : null)

  const actions = [
    hasMenu ? (
      <ActionLink key="menu" href={`/b/${r.slug}/menu`} icon={<UtensilsIcon />} label="Menu" highlight />
    ) : null,
    s.wifi && r.hasWifi ? <WifiButton key="wifi" restaurantId={r.id} /> : null,
    s.reviews && r.googleReviewUrl ? (
      <ActionLink key="review" href={r.googleReviewUrl} icon={<StarIcon />} label="Review us" track="review_click" highlight={!hasMenu} />
    ) : null,
    s.feedback ? (
      <ActionLink key="feedback" href={`/feedback/${r.slug}`} icon={<MessageSquareHeartIcon />} label="Feedback" />
    ) : null,
    s.contact && directions ? <ActionLink key="dir" href={directions} icon={<NavigationIcon />} label="Directions" track="directions_click" /> : null,
    s.contact && r.phone ? <ActionLink key="call" href={`tel:${r.phone}`} icon={<PhoneIcon />} label="Call" track="contact_click" /> : null,
    s.socials && whatsapp ? (
      <ActionLink key="wa" href={whatsapp.url} icon={<SocialIcon platform="whatsapp" className="size-6" />} label="WhatsApp" track="contact_click" />
    ) : null,
    s.contact && r.website ? <ActionLink key="web" href={r.website} icon={<GlobeIcon />} label="Website" track="contact_click" /> : null,
  ].filter(Boolean)

  const otherBranches = r.branches.filter((b) => !b.isDefault)
  const showHours = s.hours && hasAnyHours(r.hours)
  const showContact = s.contact && (r.address || r.city || r.phone || r.email)

  return (
    <article className="mx-auto min-h-dvh max-w-xl overflow-hidden bg-white sm:min-h-0 sm:rounded-3xl sm:border">
      <Tracker restaurantId={r.id} view="profile_view" />
      <Hero r={r} />

      <div className="safe-px space-y-8 pt-4 pb-10 sm:px-6">
        <header className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl leading-tight font-extrabold sm:text-3xl">{r.name}</h1>
            {s.hours ? <OpenBadge hours={r.hours} timeZone={r.timezone} /> : null}
          </div>
          {r.category || r.city ? (
            <p className="text-sm text-muted-foreground">{[r.category, r.city].filter(Boolean).join(" · ")}</p>
          ) : null}
          {r.description ? <p className="leading-relaxed whitespace-pre-line">{r.description}</p> : null}
        </header>

        {actions.length ? (
          <nav aria-label="Quick actions" className="grid grid-cols-3 gap-3">
            {actions}
          </nav>
        ) : null}

        {showHours ? (
          <Section title="Opening hours">
            <HoursList hours={r.hours} timeZone={r.timezone} />
          </Section>
        ) : null}

        {showContact ? (
          <Section title="Find us">
            <ul className="space-y-3 text-sm">
              {r.address || r.city ? (
                <li className="flex gap-3">
                  <MapPinIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                  {directions ? (
                    <a href={directions} target="_blank" rel="noopener noreferrer" data-track="directions_click" className="underline-offset-4 hover:underline">
                      {[r.address, r.city].filter(Boolean).join(", ")}
                    </a>
                  ) : (
                    <span>{[r.address, r.city].filter(Boolean).join(", ")}</span>
                  )}
                </li>
              ) : null}
              {r.phone ? (
                <li className="flex gap-3">
                  <PhoneIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <a href={`tel:${r.phone}`} data-track="contact_click" className="underline-offset-4 hover:underline">
                    {formatPhoneForDisplay(r.phone)}
                  </a>
                </li>
              ) : null}
              {r.email ? (
                <li className="flex gap-3">
                  <MailIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <a href={`mailto:${r.email}`} data-track="contact_click" className="break-all underline-offset-4 hover:underline">
                    {r.email}
                  </a>
                </li>
              ) : null}
            </ul>
          </Section>
        ) : null}

        {s.branches && otherBranches.length ? (
          <Section title="Our branches">
            <ul className="space-y-3">
              {otherBranches.map((b) => (
                <li key={b.id} className="rounded-xl border p-4 text-sm">
                  <p className="font-semibold">{b.name}</p>
                  {b.address || b.city ? (
                    <p className="text-muted-foreground">{[b.address, b.city].filter(Boolean).join(", ")}</p>
                  ) : null}
                  {b.phone ? (
                    <a href={`tel:${b.phone}`} className="mt-1 inline-block underline-offset-4 hover:underline">
                      {formatPhoneForDisplay(b.phone)}
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          </Section>
        ) : null}

        {s.socials && otherSocials.length ? (
          <Section title="Follow us">
            <ul className="flex flex-wrap gap-2">
              {otherSocials.map((x) => (
                <li key={x.platform}>
                  <a
                    href={x.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-track="social_click"
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium hover:bg-muted"
                  >
                    <SocialIcon platform={x.platform} />
                    {SOCIAL_LABELS[x.platform]}
                  </a>
                </li>
              ))}
            </ul>
          </Section>
        ) : null}

        <footer className="border-t pt-6 text-center text-xs text-muted-foreground">
          <Link href="/" className="inline-flex items-center gap-2 hover:text-foreground">
            Powered by <Logo className="text-sm" />
          </Link>
        </footer>
      </div>
    </article>
  )
}

function Hero({ r }: { r: PublicRestaurant }) {
  return (
    <div className="relative">
      <div className="aspect-[2/1] w-full bg-gradient-to-br from-brand-black to-brand-black/80">
        {r.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- Cloudinary does resizing/format; responsive srcset below
          <img
            src={cldUrl(r.coverUrl, { width: 800, height: 400 })}
            srcSet={cldSrcSet(r.coverUrl, [480, 800, 1200], 0.5)}
            sizes="(min-width: 640px) 576px, 100vw"
            alt=""
            fetchPriority="high"
            className="size-full object-cover"
          />
        ) : (
          <div className="size-full bg-[radial-gradient(circle_at_80%_20%,var(--color-brand-lime)_0,transparent_45%)] opacity-60" />
        )}
      </div>
      <div className="safe-px -mt-12 sm:px-6">
        <div className="relative size-24 overflow-hidden rounded-2xl border-4 border-white bg-brand-lime shadow-sm">
          {r.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- Cloudinary-optimised logo
            <img
              src={cldUrl(r.logoUrl, { width: 192, height: 192 })}
              alt={`${r.name} logo`}
              width={96}
              height={96}
              className="size-full object-cover"
            />
          ) : (
            <span className="grid size-full place-items-center font-heading text-3xl font-extrabold text-brand-black">
              {r.name.charAt(0).toUpperCase()}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="space-y-3">
      <h2 className="text-lg font-bold">{title}</h2>
      {children}
    </section>
  )
}

function ProfileSkeleton() {
  return (
    <div className="mx-auto max-w-xl bg-white sm:rounded-3xl sm:border" aria-busy="true" aria-label="Loading">
      <Skeleton className="aspect-[2/1] w-full rounded-none" />
      <div className="space-y-4 px-5 pt-4 pb-10">
        <Skeleton className="-mt-12 size-24 rounded-2xl" />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-4 w-1/3" />
        <div className="grid grid-cols-3 gap-3">
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
      </div>
    </div>
  )
}
