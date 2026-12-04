import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { Suspense } from "react"
import { ArrowRightIcon, BadgeCheckIcon, ChevronRightIcon, MailIcon } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { SocialIcon } from "@/features/public-page/components/social-icon"
import { Skeleton } from "@/components/ui/skeleton"
import { SUPPORT_EMAIL, SUPPORT_WHATSAPP_DISPLAY, SUPPORT_WHATSAPP_URL } from "@/config/site"
import { FEATURE_ICONS, LINK_ICONS } from "@/features/brand-page/icons"
import { getBrandPage } from "@/features/brand-page/queries"
import type { BrandPage } from "@/features/brand-page/schemas"
import { cldUrl } from "@/lib/cloudinary-url"

/**
 * Mooko's own link page: mooko.app/b/mooko. "mooko" is a reserved slug, so no restaurant can
 * claim it; this static route wins over /b/[slug]. Styled like a guest page so visitors see
 * what their own page could look like. Content is edited in Super Admin → Mooko page.
 */
export const metadata: Metadata = {
  title: "Mooko: your restaurant, one scan away",
  description:
    "Digital menu, Wi-Fi, opening hours and private guest feedback behind one QR code or NFC tag. Made for restaurants in Pakistan. 30-day free trial.",
  alternates: { canonical: "/b/mooko" },
}

export default function MookoLinkPage() {
  return (
    <Suspense fallback={<LinkPageSkeleton />}>
      <LinkPage />
    </Suspense>
  )
}

function LinkPageSkeleton() {
  return (
    <main className="min-h-dvh bg-background sm:py-6" aria-busy="true">
      <div className="mx-auto max-w-xl">
        <Skeleton className="h-44 rounded-none sm:h-52 sm:rounded-t-3xl" />
        <div className="safe-px flex flex-col items-center gap-3 pt-6">
          <Skeleton className="h-9 w-40" />
          <Skeleton className="h-4 w-60" />
          <Skeleton className="mt-4 h-[3.25rem] w-full rounded-2xl" />
        </div>
      </div>
    </main>
  )
}

async function LinkPage() {
  const p = await getBrandPage()
  const tiles = (p.showWhatsapp ? 1 : 0) + (p.showEmail ? 1 : 0)
  return (
    <main className="min-h-dvh bg-background sm:py-6">
      <article className="mx-auto min-h-dvh max-w-xl overflow-hidden bg-background pb-10 sm:min-h-0 sm:rounded-3xl sm:border">
        {/* Hero */}
        <div className="relative h-44 overflow-hidden bg-brand-black sm:h-52">
          <span
            aria-hidden
            className="absolute inset-0 bg-[radial-gradient(70%_80%_at_50%_0%,rgb(199_243_107/0.35),transparent_70%)]"
          />
          <span
            aria-hidden
            className="absolute inset-0 opacity-[0.07] [background-image:radial-gradient(rgb(255_255_255)_1px,transparent_1px)] [background-size:18px_18px]"
          />
        </div>

        <header className="safe-px relative z-10 -mt-12 flex flex-col items-center text-center sm:px-6">
          <span className="rise grid size-24 place-items-center overflow-hidden rounded-[1.75rem] bg-white shadow-[0_8px_24px_rgb(17_17_17/0.16)] ring-4 ring-background">
            <Image src="/icons/icon-192.png" alt="" width={96} height={96} className="size-full" priority />
          </span>
          <h1 className="rise mt-4 [--i:1]">
            <Logo className="text-[2.25rem]" />
          </h1>
          {p.subtitle ? <p className="rise mt-1 text-sm text-muted-foreground [--i:1]">{p.subtitle}</p> : null}
          {p.intro ? (
            <p className="rise mt-3 max-w-sm text-[0.9375rem] leading-relaxed text-pretty whitespace-pre-line text-foreground/75 [--i:2]">
              {p.intro}
            </p>
          ) : null}

          <Link
            href="/register"
            className="rise pressable mt-6 flex h-[3.25rem] w-full items-center justify-between gap-3 rounded-2xl bg-brand-black px-5 text-white shadow-[0_6px_20px_rgb(17_17_17/0.18)] [--i:3] hover:bg-brand-black/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span className="truncate font-heading text-lg font-semibold">{p.ctaLabel}</span>
            <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-lime text-brand-black">
              <ArrowRightIcon className="size-5" />
            </span>
          </Link>
          {p.ctaNote ? (
            <p className="rise mt-2 inline-flex items-center gap-1.5 text-xs text-muted-foreground [--i:3]">
              <BadgeCheckIcon className="size-3.5 shrink-0 text-success" aria-hidden />
              {p.ctaNote}
            </p>
          ) : null}
        </header>

        {tiles > 0 ? (
          <section aria-label="Talk to us" className={`safe-px mt-8 grid gap-3 sm:px-6 ${tiles === 2 ? "grid-cols-2" : ""}`}>
            {p.showWhatsapp ? (
              <a
                href={SUPPORT_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="pressable flex min-h-24 min-w-0 flex-col justify-between rounded-2xl bg-brand-lime p-4 text-brand-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <SocialIcon platform="whatsapp" className="size-6" />
                <span className="min-w-0">
                  <span className="block font-semibold">WhatsApp us</span>
                  <span className="block truncate text-xs text-brand-black/75 tabular-nums">{SUPPORT_WHATSAPP_DISPLAY}</span>
                </span>
              </a>
            ) : null}
            {p.showEmail ? (
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="pressable flex min-h-24 min-w-0 flex-col justify-between rounded-2xl bg-white p-4 ring-1 ring-black/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <MailIcon className="size-6" aria-hidden />
                <span className="min-w-0">
                  <span className="block font-semibold">Email us</span>
                  <span className="block truncate text-xs text-muted-foreground">{SUPPORT_EMAIL}</span>
                </span>
              </a>
            ) : null}
          </section>
        ) : null}

        {p.links.length ? (
          <nav aria-label="Mooko links" className="safe-px mt-3 sm:px-6">
            <ul className="divide-y overflow-hidden rounded-2xl bg-white ring-1 ring-black/[0.06]">
              {p.links.map((l, i) => {
                const Icon = LINK_ICONS[l.icon].icon
                const external = !l.href.startsWith("/")
                const body = (
                  <>
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-muted">
                      <Icon className="size-[18px]" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{l.label}</span>
                      {l.hint ? <span className="block truncate text-xs text-muted-foreground">{l.hint}</span> : null}
                    </span>
                    <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                  </>
                )
                const cls =
                  "flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring"
                return (
                  <li key={`${i}-${l.href}`}>
                    {external ? (
                      <a href={l.href} className={cls} target="_blank" rel="noopener noreferrer">
                        {body}
                      </a>
                    ) : (
                      <Link href={l.href} className={cls}>
                        {body}
                      </Link>
                    )}
                  </li>
                )
              })}
            </ul>
          </nav>
        ) : null}

        {p.features.length ? (
          <section
            aria-labelledby={p.featuresTitle ? "features-title" : undefined}
            aria-label={p.featuresTitle ? undefined : "Features"}
            className="safe-px mt-8 sm:px-6"
          >
            {p.featuresTitle ? (
              <h2 id="features-title" className="text-lg font-bold">
                {p.featuresTitle}
              </h2>
            ) : null}
            <ul className="mt-3 grid gap-3 sm:grid-cols-2 [&>li]:min-w-0">
              {p.features.map((f, i) => {
                const Icon = FEATURE_ICONS[f.icon].icon
                return (
                  <li key={`${i}-${f.title}`} className="flex gap-3 rounded-2xl bg-white p-4 ring-1 ring-black/[0.06]">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-black text-brand-lime">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-semibold break-words">{f.title}</span>
                      {f.body ? <span className="block text-sm break-words text-muted-foreground">{f.body}</span> : null}
                    </span>
                  </li>
                )
              })}
            </ul>
          </section>
        ) : null}
        {p.founder.name ? <FounderCard founder={p.founder} /> : null}
        <footer className="safe-px mt-10 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground sm:px-6">
          <Link href="/" className="inline-flex min-h-11 items-center hover:text-foreground">
            mooko.app
          </Link>
          <Link href="/privacy" className="inline-flex min-h-11 items-center hover:text-foreground">
            Privacy
          </Link>
          <Link href="/terms" className="inline-flex min-h-11 items-center hover:text-foreground">
            Terms
          </Link>
        </footer>
      </article>
    </main>
  )
}

/** "LinkedIn" for linkedin.com links, etc.; otherwise the bare host. */
function linkLabel(url: string) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "")
    const known: Record<string, string> = {
      "linkedin.com": "LinkedIn",
      "instagram.com": "Instagram",
      "x.com": "X",
      "twitter.com": "X",
      "facebook.com": "Facebook",
      "github.com": "GitHub",
      "youtube.com": "YouTube",
      "tiktok.com": "TikTok",
    }
    return known[host] ? `Follow on ${known[host]}` : `Visit ${host}`
  } catch {
    return "View profile"
  }
}

function FounderCard({ founder }: { founder: BrandPage["founder"] }) {
  const initials = founder.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("")
  return (
    <section aria-labelledby="founder-title" className="safe-px mt-8 sm:px-6">
      <h2 id="founder-title" className="text-lg font-bold">
        Made by
      </h2>
      <div className="mt-3 overflow-hidden rounded-3xl bg-brand-black p-5 text-white">
        <div className="flex items-center gap-4">
          {founder.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- Cloudinary delivers the sized, compressed image
            <img
              src={cldUrl(founder.photoUrl, { width: 160, height: 160 })}
              alt={founder.name}
              width={64}
              height={64}
              loading="lazy"
              className="size-16 shrink-0 rounded-2xl object-cover ring-2 ring-brand-lime"
            />
          ) : (
            <span
              aria-hidden
              className="grid size-16 shrink-0 place-items-center rounded-2xl bg-brand-lime font-heading text-xl font-extrabold text-brand-black"
            >
              {initials}
            </span>
          )}
          <div className="min-w-0">
            <p className="font-heading text-lg leading-tight font-bold break-words">{founder.name}</p>
            {founder.role ? <p className="mt-0.5 text-sm break-words text-white/70">{founder.role}</p> : null}
          </div>
        </div>
        {founder.bio ? (
          <p className="mt-4 text-[0.9375rem] leading-relaxed whitespace-pre-line text-pretty break-words text-white/85">
            {founder.bio}
          </p>
        ) : null}
        {founder.linkUrl ? (
          <a
            href={founder.linkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="pressable mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-white/10 px-4 text-sm font-semibold ring-1 ring-white/15 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-lime"
          >
            {linkLabel(founder.linkUrl)} <ArrowRightIcon className="size-4" aria-hidden />
          </a>
        ) : null}
      </div>
    </section>
  )
}
