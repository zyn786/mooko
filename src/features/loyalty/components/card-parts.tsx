import Link from "next/link"
import type { ReactNode } from "react"
import { ArrowLeftIcon, GiftIcon, InfoIcon, UserRoundIcon } from "lucide-react"
import { cldUrl } from "@/lib/cloudinary-url"

/* The stamp card page's building blocks, the same before and after joining. */

const WRAP = "safe-px mx-auto w-full max-w-5xl"
export const ICON_BUTTON = "pressable grid size-11 shrink-0 place-items-center rounded-full border bg-white hover:bg-muted"

export function CardHeader({ slug, name, place, action }: { slug: string; name: string; place: string | null; action?: ReactNode }) {
  return (
    <header className={`${WRAP} safe-pt`}>
      <div className="flex items-center gap-3 pt-3 pb-1 max-[359px]:gap-2">
        <Link href={`/b/${slug}`} aria-label={`Back to ${name}`} className={ICON_BUTTON}>
          <ArrowLeftIcon className="size-5" aria-hidden />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-heading text-[1.375rem] leading-7 font-bold tracking-tight max-[359px]:text-xl">Stamp card</h1>
          <p className="truncate text-[0.8125rem] text-muted-foreground">
            {name}
            {place ? ` · ${place}` : ""}
          </p>
        </div>
        {action}
        <Link href="/me" aria-label="My profile and other cards" className={ICON_BUTTON}>
          <UserRoundIcon className="size-5" aria-hidden />
        </Link>
      </div>
    </header>
  )
}

export function CardHead({ name, logoUrl, line, children }: { name: string; logoUrl: string | null; line: string; children?: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- Cloudinary serves the right size
        <img src={cldUrl(logoUrl, { width: 96, height: 96 })} alt="" width={40} height={40} className="size-10 shrink-0 rounded-full bg-white object-cover" />
      ) : null}
      <div className="min-w-0 flex-1">
        <p className="truncate font-heading font-semibold tracking-tight">{name}</p>
        <p className="text-xs text-white/70">{line}</p>
      </div>
      {children}
    </div>
  )
}

export function RewardRow({
  title,
  note,
  ready = false,
  progress,
  badge,
  children,
}: {
  title: string
  note: ReactNode
  ready?: boolean
  /** 0 to 1. */
  progress?: number
  badge?: string
  children?: ReactNode
}) {
  return (
    <li className="flex items-center gap-3 rounded-2xl border bg-white p-3">
      <span aria-hidden className={`grid size-14 shrink-0 place-items-center rounded-xl ${ready ? "bg-brand-lime text-brand-black" : "bg-muted"}`}>
        <GiftIcon className="size-6" />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="font-heading font-semibold tracking-tight text-pretty break-words">{title}</h3>
        <p className="text-[0.8125rem] text-muted-foreground">{note}</p>
        {progress === undefined ? null : (
          <div aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-brand-lime transition-[width] duration-500 ease-out" style={{ width: `${progress * 100}%` }} />
          </div>
        )}
      </div>
      {badge ? <span className="shrink-0 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium tabular-nums">{badge}</span> : null}
      {children}
    </li>
  )
}

/** One column on phones; from 1024px the card stays in view on the left. */
export function CardLayout({
  card,
  rewards,
  ready = 0,
  joined = false,
  recent,
  how,
}: {
  card: ReactNode
  rewards: ReactNode
  ready?: number
  joined?: boolean
  recent?: ReactNode
  how: string | null
}) {
  return (
    <main className={`${WRAP} grid items-start gap-8 pt-4 pb-10 lg:grid-cols-2`}>
      <div className="grid min-w-0 gap-3">{card}</div>
      <div className="grid min-w-0 gap-8">
        <section aria-labelledby="rewards" className="has-[ul:empty]:hidden">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 id="rewards" className="font-heading text-[1.375rem] leading-7 font-bold tracking-tight">
              {joined ? "Rewards" : "What you’ll earn"}
            </h2>
            {ready ? <span className="text-xs text-muted-foreground">{ready} ready to use</span> : null}
          </div>
          <ul className="grid gap-3">{rewards}</ul>
        </section>
        {recent ? (
          <section aria-labelledby="recent">
            <h2 id="recent" className="mb-3 font-heading text-[1.375rem] leading-7 font-bold tracking-tight">
              Recent stamps
            </h2>
            {recent}
          </section>
        ) : null}
        {how ? (
          <section aria-labelledby="how" className="flex gap-3 rounded-2xl bg-muted p-4">
            <InfoIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            <div>
              <h2 id="how" className="text-[0.9375rem] font-semibold">
                How to earn stamps
              </h2>
              <p className="mt-1 text-[0.8125rem] text-muted-foreground">{how}</p>
            </div>
          </section>
        ) : null}
      </div>
    </main>
  )
}
