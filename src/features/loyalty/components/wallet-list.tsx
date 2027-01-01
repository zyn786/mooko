"use client"

import Link from "next/link"
import { useId, useState, type ReactNode } from "react"
import { ChevronDownIcon, GiftIcon, QrCodeIcon } from "lucide-react"
import { cn } from "cn"
import { cldUrl } from "@/lib/cloudinary-url"
import { initials } from "@/lib/initials"
import type { CardSnapshot } from "../card-snapshot"

export type HistoryEntry = { id: string; text: string; when: string; used: boolean }
export type ProfileCard = {
  slug: string
  name: string
  place: string | null
  logoUrl: string | null
  /** Null while the card is paused. */
  offer: { stampsRequired: number; rewardLabel: string } | null
  birthdayPerk: string | null
  snapshot: CardSnapshot
  /** The café's page is public: its card and code can be opened. */
  open: boolean
  history: HistoryEntry[]
}

/** The guest's cards, one per restaurant. Each keeps its own stamps; nothing is shared across restaurants. */
export function WalletList({ cards, onPass }: { cards: ProfileCard[]; onPass: (slug: string) => void }) {
  return (
    <section aria-labelledby="wallet" className="grid gap-3">
      <h2 id="wallet" className="font-heading text-lg font-semibold tracking-tight">
        Your stamp cards
      </h2>
      {cards.length ? (
        <ul className="grid gap-3">
          {cards.map((c) => (
            <WalletCard key={c.slug} card={c} onPass={() => onPass(c.slug)} />
          ))}
        </ul>
      ) : (
        <div className="grid justify-items-center gap-2 rounded-2xl border bg-white px-6 py-8 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-muted">
            <GiftIcon className="size-5" aria-hidden />
          </span>
          <p className="font-heading font-semibold tracking-tight">No stamp cards yet</p>
          <p className="max-w-xs text-sm text-muted-foreground">Scan the Mooko code at a café with a stamp card and tap &ldquo;Get my card&rdquo;.</p>
        </div>
      )}
    </section>
  )
}

/** A row that opens what is under it. */
function Opens({ label, children, className }: { label: ReactNode; children: ReactNode; className?: string }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className={cn("w-full text-left hover:bg-muted/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring", className)}
      >
        {label}
        <ChevronDownIcon className={cn("absolute right-4 bottom-4 size-5 text-muted-foreground transition-transform motion-reduce:transition-none", open && "rotate-180")} aria-hidden />
      </button>
      <div id={id} hidden={!open} className="border-t bg-background px-4 py-3.5">
        {children}
      </div>
    </>
  )
}

function WalletCard({ card: c, onPass }: { card: ProfileCard; onPass: () => void }) {
  const total = c.offer?.stampsRequired ?? 0
  const stamps = Math.min(c.snapshot.stamps, total)
  const ready = c.snapshot.rewards > 0
  const reward = c.snapshot.reward ?? c.offer?.rewardLabel
  return (
    <li className="overflow-hidden rounded-2xl border bg-white">
      <Opens
        className="relative grid gap-3.5 p-4"
        label={
          <>
            <span className="flex flex-wrap items-center gap-3">
              {c.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- Cloudinary serves the right size
                <img src={cldUrl(c.logoUrl, { width: 96, height: 96 })} alt="" width={44} height={44} className="size-11 shrink-0 rounded-full border object-cover" />
              ) : (
                <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-black font-heading font-semibold text-white">
                  {initials(c.name)}
                </span>
              )}
              {/* A long name or reward puts the reward on its own line. */}
              <span className="min-w-24 flex-1">
                <span className="block font-heading font-semibold tracking-tight break-words">{c.name}</span>
                {c.place ? <span className="block truncate text-[0.8125rem] text-muted-foreground">{c.place}</span> : null}
              </span>
              {reward ? (
                <span
                  className={cn(
                    "inline-flex max-w-full items-center gap-1 rounded-2xl px-2.5 py-1 text-xs font-semibold",
                    ready ? "bg-brand-lime text-brand-black" : "bg-muted",
                  )}
                >
                  <GiftIcon className="size-3.5 shrink-0" aria-hidden />
                  <span className="min-w-0 break-words">
                    {reward}
                    {ready ? " ready" : ""}
                  </span>
                </span>
              ) : null}
            </span>
            <span className="flex min-h-5 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 pr-8">
              {c.offer ? (
                <>
                  <span aria-hidden className="flex flex-wrap items-center gap-1.5">
                    {Array.from({ length: total }, (_, i) => (
                      <span key={i} className={cn("size-3 rounded-full border", i < stamps ? "border-brand-black/20 bg-brand-lime" : "border-input bg-background")} />
                    ))}
                  </span>
                  <span className="text-xs font-semibold tabular-nums">
                    <span className="sr-only">Stamps: </span>
                    {stamps} / {total} · {total - stamps} to go
                  </span>
                </>
              ) : (
                <span className="text-[0.8125rem] text-muted-foreground">
                  {c.open ? "Paused for now." : "This café's page is offline."} You keep your{" "}
                  {c.snapshot.stamps === 1 ? "stamp" : c.snapshot.stamps ? `${c.snapshot.stamps} stamps` : "card"}.
                </span>
              )}
            </span>
          </>
        }
      >
        <History entries={c.history.slice(0, 3)} />
        {c.open ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {c.offer || (ready && c.snapshot.verified) ? (
              <button
                type="button"
                onClick={onPass}
                aria-haspopup="dialog"
                className="pressable inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-brand-lime px-4 text-sm font-semibold whitespace-nowrap text-brand-black"
              >
                <QrCodeIcon className="size-4" aria-hidden />
                Show my pass
              </button>
            ) : null}
            <Link
              href={`/me/card/${c.slug}`}
              aria-label={`Full card at ${c.name}`}
              className="pressable inline-flex h-11 items-center justify-center rounded-full border bg-white px-4 text-sm font-medium hover:bg-muted"
            >
              Full card
            </Link>
          </div>
        ) : null}
      </Opens>
    </li>
  )
}

function History({ entries }: { entries: HistoryEntry[] }) {
  if (!entries.length) return <p className="text-sm text-muted-foreground">Your first stamp will show up here.</p>
  return (
    <ul className="grid gap-2.5">
      {entries.map((e) => (
        <li key={e.id} className="flex items-center justify-between gap-3 text-sm">
          <span className="min-w-0">
            <span className="block font-medium break-words">{e.text}</span>
            <span className="block text-[0.8125rem] text-muted-foreground">{e.when}</span>
          </span>
          <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold", e.used ? "bg-muted text-muted-foreground" : "bg-brand-lime/35")}>{e.used ? "Used" : "+1"}</span>
        </li>
      ))}
    </ul>
  )
}

/** The latest stamps and used rewards at every café. Nothing until there is one. */
export function RecentActivity({ entries }: { entries: HistoryEntry[] }) {
  if (!entries.length) return null
  return (
    <section aria-label="Recent activity" className="overflow-hidden rounded-2xl border bg-white">
      <Opens className="relative flex min-h-13 items-center px-4" label={<span className="font-heading font-semibold tracking-tight">Recent activity</span>}>
        <History entries={entries} />
      </Opens>
    </section>
  )
}
