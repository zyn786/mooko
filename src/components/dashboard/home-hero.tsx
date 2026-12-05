import Link from "next/link"
import { ArrowUpRightIcon, MapPinIcon, SettingsIcon } from "lucide-react"
import { cn } from "cn"
import { appUrl } from "@/config/env"
import { cldUrl } from "@/lib/cloudinary-url"
import { CopyIconButton } from "./copy-icon-button"

type Tone = "live" | "warn" | "off"

/** Black strip at the top of the dashboard home: logo, name, page status and the main shortcuts. */
export function HomeHero({
  name,
  slug,
  logoUrl,
  address,
  status,
  tone,
  live,
  canEditSettings,
  note,
}: {
  name: string
  slug: string
  logoUrl: string | null
  address: string | null
  status: string
  tone: Tone
  live: boolean
  canEditSettings: boolean
  /** Why the page is not live, when it is not. */
  note?: string
}) {
  const url = `${appUrl}/b/${slug}`
  const host = url.replace(/^https?:\/\//, "")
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
      <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <Link
            href="/dashboard/profile"
            className="pressable relative shrink-0 rounded-2xl ring-2 ring-white/10 hover:ring-brand-lime/60"
            aria-label="Edit profile"
          >
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- Cloudinary already resizes it.
              <img
                src={cldUrl(logoUrl, { width: 128, height: 128 })}
                alt=""
                width={64}
                height={64}
                className="size-14 rounded-2xl bg-white object-cover sm:size-16"
              />
            ) : (
              <span className="grid size-14 place-items-center rounded-2xl bg-brand-lime font-heading text-2xl font-extrabold text-brand-black sm:size-16">
                {name.trim().charAt(0).toUpperCase() || "M"}
              </span>
            )}
          </Link>
          <div className="min-w-0">
            <h1 className="font-heading text-xl leading-tight font-bold tracking-tight break-words sm:text-2xl">{name}</h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-bold",
                  tone === "live" && "bg-brand-lime text-brand-black",
                  tone === "warn" && "bg-amber-300 text-brand-black",
                  tone === "off" && "bg-white/15 text-white",
                )}
              >
                <span aria-hidden className={cn("size-1.5 rounded-full", tone === "off" ? "bg-white/70" : "bg-brand-black")} />
                {status}
              </span>
              {address ? (
                <span className="inline-flex min-w-0 items-center gap-1 text-white/60">
                  <MapPinIcon className="size-3.5 shrink-0" aria-hidden />
                  <span className="line-clamp-1 break-all">{address}</span>
                </span>
              ) : null}
            </div>
            {note ? <p className="mt-2 max-w-prose text-sm text-white/70">{note}</p> : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {live ? (
            <div className="flex h-11 min-w-0 flex-1 items-stretch overflow-hidden rounded-full bg-white/10 ring-1 ring-white/15 lg:flex-none">
              <Link
                href={`/b/${slug}`}
                target="_blank"
                rel="noopener"
                className="group inline-flex min-w-0 flex-1 items-center gap-2 pr-2 pl-4 text-sm font-semibold hover:bg-white/10"
              >
                <span className="truncate">
                  <span className="sm:hidden">View page</span>
                  <span className="hidden sm:inline">{host}</span>
                </span>
                <ArrowUpRightIcon
                  className="size-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
                  aria-hidden
                />
                <span className="sr-only"> — view public page (opens in a new tab)</span>
              </Link>
              <span aria-hidden className="my-2.5 w-px bg-white/15" />
              <CopyIconButton value={url} label="Copy page link" className="text-white/80 hover:bg-white/10 hover:text-white" />
            </div>
          ) : (
            <Link
              href="/dashboard/profile"
              className="pressable inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-brand-lime px-4 text-sm font-semibold text-brand-black lg:flex-none"
            >
              Finish your profile
            </Link>
          )}
          {canEditSettings ? (
            <Link
              href="/dashboard/settings"
              aria-label="Settings"
              title="Settings"
              className="pressable grid size-11 shrink-0 place-items-center rounded-full bg-white text-brand-black hover:bg-brand-lime"
            >
              <SettingsIcon className="size-5" aria-hidden />
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  )
}
