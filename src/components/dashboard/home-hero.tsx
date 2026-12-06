import Link from "next/link"
import { ArrowRightIcon, ArrowUpRightIcon, MapPinIcon } from "lucide-react"
import { cn } from "cn"
import { appUrl } from "@/config/env"
import { cldUrl } from "@/lib/cloudinary-url"
import { CopyIconButton } from "./copy-icon-button"

type Tone = "live" | "warn" | "off"

export type HeroStat = { label: string; value: number; definition: string }

const fmt = new Intl.NumberFormat("en")

/** Phones/tablets: last-7-days stats as 2×2 white tiles (24px value, 13px label), below the feedback. */
export function HomeStats({ stats, className }: { stats: HeroStat[]; className?: string }) {
  return (
    <section aria-labelledby="home-stats" className={cn("lg:hidden", className)}>
      <div className="mb-2 flex items-center justify-between gap-3 px-1">
        <h2 id="home-stats" className="text-[1.0625rem] font-semibold">
          Last 7 days
        </h2>
        <Link
          href="/dashboard/analytics"
          className="pressable inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm font-semibold underline-offset-4 hover:underline"
        >
          Full analytics <ArrowRightIcon className="size-4" aria-hidden />
        </Link>
      </div>
      <dl className="grid grid-cols-2 gap-3 [&>*]:min-w-0">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-2xl bg-white px-4 py-3 shadow-[0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-black/[0.05]"
            title={s.definition}
          >
            <dt className="text-xs break-words text-muted-foreground">{s.label}</dt>
            <dd className="mt-0.5 font-heading text-2xl leading-tight font-extrabold tabular-nums">{fmt.format(s.value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/**
 * Black strip at the top of the dashboard home: logo, name (opens the guest page when live),
 * page status, the page link, and the last 7 days at a glance.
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
        <Link
          href="/dashboard/profile"
          className="pressable shrink-0 rounded-2xl ring-2 ring-white/10 hover:ring-brand-lime/60"
          aria-label="Edit profile"
        >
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
        </Link>

        <div className="min-w-0 flex-1 basis-48">
          <h1 className="font-heading text-xl leading-tight font-bold tracking-tight sm:text-2xl">
            {live ? (
              <Link
                href={`/b/${slug}`}
                target="_blank"
                rel="noopener"
                className="group inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-lg underline-offset-4 hover:underline"
              >
                <span className="break-words">{name}</span>
                {badge}
                <ArrowUpRightIcon
                  className="size-5 shrink-0 text-white/60 transition-transform duration-200 group-hover:text-brand-lime motion-reduce:transition-none"
                  aria-hidden
                />
                <span className="sr-only"> — view public page (opens in a new tab)</span>
              </Link>
            ) : (
              <span className="inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1">
                <span className="break-words">{name}</span>
                {badge}
              </span>
            )}
          </h1>
          {address ? (
            <p className="mt-1 flex min-w-0 items-center gap-1 text-sm text-white/60">
              <MapPinIcon className="size-3.5 shrink-0" aria-hidden />
              <span className="line-clamp-1 break-all">{address}</span>
            </p>
          ) : null}
          {note ? <p className="mt-2 max-w-prose text-sm text-white/70">{note}</p> : null}
        </div>

        {live ? (
          <div className="flex h-9 max-w-full items-center rounded-full bg-white/10 pl-3 ring-1 ring-white/15">
            <span className="min-w-0 truncate text-xs font-medium text-white/80" title={url}>
              {host}
            </span>
            <CopyIconButton
              value={url}
              label="Copy page link"
              className="h-9 w-10 rounded-full text-white/80 hover:bg-white/10 hover:text-white"
            />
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

      {/* Desktop: the week at a glance inside the strip. Phones: <HomeStats> further down the page. */}
      <div className="relative mt-4 border-t border-white/10 pt-4 max-lg:hidden">
        <div className="mb-2 flex items-center justify-between gap-3">
          <h2 className="text-[0.8125rem] font-semibold text-white/70 lg:text-xs lg:font-medium lg:tracking-wide lg:text-white/60 lg:uppercase">
            Last 7 days
          </h2>
          <Link
            href="/dashboard/analytics"
            className="inline-flex min-h-9 items-center gap-1 rounded-full px-2 text-xs font-semibold text-brand-lime hover:bg-white/10"
          >
            Full analytics <ArrowRightIcon className="size-3.5" aria-hidden />
          </Link>
        </div>
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4 [&>*]:min-w-0">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl bg-white/[0.06] px-3.5 py-3 ring-1 ring-white/10" title={s.definition}>
              <dt className="text-xs break-words text-white/60">{s.label}</dt>
              <dd className="mt-0.5 font-heading text-2xl leading-tight font-extrabold tabular-nums">{fmt.format(s.value)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
