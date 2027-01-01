import Link from "next/link"
import { ArrowUpRightIcon, MapPinIcon } from "lucide-react"
import { cn } from "cn"
import { appUrl } from "@/config/env"
import { cldUrl } from "@/lib/cloudinary-url"
import { CopyIconButton } from "./copy-icon-button"
import { HeroWeek, type HeroStat } from "./hero-week"
import { ShareIconButton } from "./share-icon-button"

type Tone = "live" | "warn" | "off"

export type { HeroStat }

/**
 * Black strip at the top of the dashboard home: the page's H1 (Home), logo, name, page status,
 * the page link (the only one on Home) with Edit profile, and the last 7 days at a glance.
 */
export function HomeHero({
  name,
  slug,
  logoUrl,
  address,
  status,
  tone,
  live,
  note,
  stats,
}: {
  name: string
  slug: string
  logoUrl: string | null
  address: string | null
  status: string
  tone: Tone
  live: boolean
  /** Why the page is not live, when it is not. */
  note?: string
  stats: HeroStat[]
}) {
  const url = `${appUrl}/b/${slug}`
  const host = url.replace(/^https?:\/\/(www\.)?/, "")

  const badge = (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-bold",
        tone === "live" && "bg-brand-lime text-brand-black",
        tone === "warn" && "bg-amber-300 text-brand-black",
        tone === "off" && "bg-white/15 text-white",
      )}
    >
      <span aria-hidden className={cn("size-1.5 rounded-full", tone === "off" ? "bg-white/70" : "bg-brand-black")} />
      {status}
    </span>
  )

  return (
    <section
      aria-label="Your restaurant"
      className="rise relative overflow-hidden rounded-3xl bg-brand-black p-4 text-white sm:p-5"
    >
      {/* Soft lime glow, decorative only. */}
      <span
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-16 size-64 rounded-full bg-brand-lime/15 blur-3xl"
      />

      <div className="relative flex flex-wrap items-center gap-x-4 gap-y-3">
        {/* Not a link: "Edit profile" (live) or "Finish your profile" sits beside it. */}
        <span className="shrink-0 rounded-2xl ring-2 ring-white/10">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- Cloudinary already resizes it.
            <img
              src={cldUrl(logoUrl, { width: 112, height: 112 })}
              alt=""
              width={56}
              height={56}
              className="size-12 rounded-2xl bg-white object-cover sm:size-14"
            />
          ) : (
            <span className="grid size-12 place-items-center rounded-2xl bg-brand-lime font-heading text-xl font-extrabold text-brand-black sm:size-14">
              {name.trim().charAt(0).toUpperCase() || "M"}
            </span>
          )}
        </span>

        <div className="min-w-0 flex-1 basis-48">
          {/* The page is Home (same word as the nav); the restaurant name is the strip's subject. */}
          <h1 className="text-xs font-semibold tracking-wide text-white/60 uppercase">Home</h1>
          <h2 className="mt-0.5 inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 font-heading text-xl leading-tight font-bold tracking-tight sm:text-2xl">
            <span className="break-words">{name}</span>
            {badge}
          </h2>
          {address ? (
            <p className="mt-1 flex min-w-0 items-center gap-1 text-sm text-white/60">
              <MapPinIcon className="size-3.5 shrink-0" aria-hidden />
              <span className="line-clamp-1 break-all">{address}</span>
            </p>
          ) : null}
          {note ? <p className="mt-2 max-w-prose text-sm text-white/70">{note}</p> : null}
        </div>

        {live ? (
          <div className="flex max-w-full flex-wrap items-center gap-2 max-sm:w-full max-sm:flex-nowrap">
          {/* Home shows the page link once: here below xl, in the live preview's QR card from xl. */}
          <div className="flex h-9 max-w-full min-w-0 items-center rounded-full bg-white/10 pl-3 ring-1 ring-white/15 xl:hidden">
            <a
              href={`/b/${slug}`}
              target="_blank"
              rel="noopener"
              title={url}
              className="relative hit-target inline-flex min-w-0 items-center gap-1 text-xs font-medium text-white/80 underline-offset-4 hover:text-white hover:underline"
            >
              <span className="truncate">{host}</span>
              <ArrowUpRightIcon className="size-3.5 shrink-0" aria-hidden />
              <span className="sr-only"> (opens your page in a new tab)</span>
            </a>
            <CopyIconButton
              value={url}
              label="Copy page link"
              className="h-9 rounded-full text-white/80 hover:bg-white/10 hover:text-white relative hit-target w-11"
            />
            <ShareIconButton
              title={name}
              url={url}
              label="Share page link"
              className="pressable relative hit-target grid h-9 w-11 place-items-center rounded-full text-white/80 hover:bg-white/10 hover:text-white sm:hidden"
            />
          </div>
          <Link
            href="/dashboard/profile"
            className="pressable relative hit-target inline-flex h-9 shrink-0 items-center rounded-full px-4 text-sm font-semibold text-white ring-1 ring-white/25 hover:bg-white/10"
          >
            {/* Phones: "Edit", so it stays beside the page link. */}
            Edit<span className="max-sm:sr-only">&nbsp;profile</span>
          </Link>
          </div>
        ) : (
          <Link
            href="/dashboard/profile"
            className="pressable inline-flex h-9 items-center rounded-full bg-brand-lime px-4 text-sm font-semibold text-brand-black"
          >
            Finish your profile
          </Link>
        )}
      </div>

      {/* The week at a glance inside the strip, on every screen size (2×2 on phones, 4 across from 640px). */}
      <HeroWeek stats={stats} />
    </section>
  )
}
