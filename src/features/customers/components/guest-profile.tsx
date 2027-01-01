"use client"

import Link from "next/link"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { ArrowLeftIcon, MessageCircleIcon, QrCodeIcon, UserRoundIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { Mascot, type MascotHandle } from "@/components/mascot/mascot"
import { Tabs, tabPanelProps, useTabParam, useTabsId, type TabItem } from "@/components/ui/tabs"
import { PassSheet } from "@/features/loyalty/components/pass"
import { RecentActivity, WalletList, type HistoryEntry, type ProfileCard } from "@/features/loyalty/components/wallet-list"
import { useCardUpdates } from "@/features/loyalty/use-card-updates"
import { useLiveCode } from "@/features/loyalty/use-live-code"
import { SavedDishes } from "@/features/menu/components/public/saved-dishes"
import { useSavedDishes } from "@/features/menu/use-saved-dishes"
import { initials } from "@/lib/initials"
import { jumpTo } from "./setup-steps"

type Tab = "rewards" | "saved" | "account"

/**
 * The guest's profile (/me): who they are and Mooko's tip on black, then Rewards, Saved and Account.
 * From 1024px the black card stays in view on the left.
 */
export function GuestProfile({
  name,
  cards,
  activity,
  tips,
  toVerify,
  account,
}: {
  name: string | null
  /** Null while loyalty is off. */
  cards: ProfileCard[] | null
  activity: HistoryEntry[]
  tips: string[]
  /** WhatsApp is set up and this guest hasn't confirmed a number. */
  toVerify: boolean
  account: ReactNode
}) {
  const saved = useSavedDishes()
  const [tab, setTab] = useTabParam("tab", cards ? ["rewards", "saved", "account"] : ["saved", "account"], cards ? "rewards" : "account")
  const idBase = useTabsId()
  const jump = useRef<string | null>(null)
  const ready = cards?.reduce((n, c) => n + c.snapshot.rewards, 0) ?? 0
  const withPass = cards?.filter((c) => c.open && (c.offer || (c.snapshot.rewards && c.snapshot.verified))) ?? []

  const [passSlug, setPassSlug] = useState<string | null>(null)
  const [passOpen, setPassOpen] = useState(false)
  const pass = withPass.find((c) => c.slug === passSlug) ?? withPass[0]
  const version = pass ? `${pass.snapshot.stamps}.${pass.snapshot.completedCount}.${pass.snapshot.rewards}` : ""
  const live = useLiveCode(pass?.slug ?? "", passOpen && !!pass, version)
  const openPass = (slug: string) => {
    setPassSlug(slug)
    setPassOpen(true)
  }

  // Links from a stamp card name the field (/me?tab=account#me-whatsapp).
  useEffect(() => {
    if (/^#me-\w+$/.test(window.location.hash)) jumpTo(window.location.hash.slice(1))
  }, [])
  // The field can only be reached once its tab is on screen.
  useEffect(() => {
    if (tab !== "account" || !jump.current) return
    jumpTo(jump.current)
    jump.current = null
  }, [tab])

  const items: TabItem[] = [
    ...(cards ? [{ value: "rewards", label: "Rewards", count: ready || undefined }] : []),
    { value: "saved", label: "Saved", count: saved.count || undefined },
    { value: "account", label: "Account", alert: toVerify ? "WhatsApp not confirmed" : undefined },
  ]
  const stats: { label: string; value: number; to: Tab }[] = [
    { label: ready === 1 ? "Reward ready" : "Rewards ready", value: ready, to: "rewards" },
    { label: cards?.length === 1 ? "Café" : "Cafés", value: cards?.length ?? 0, to: "rewards" },
    { label: "Saved", value: saved.count, to: "saved" },
  ]
  const back = cards?.find((c) => c.open)

  return (
    <>
      <header className="safe-px safe-pt mx-auto max-w-xl lg:max-w-5xl">
        <div className="flex items-center gap-3 pt-3 pb-1">
          <Link
            href={back ? `/b/${back.slug}` : "/"}
            aria-label={back ? `Back to ${back.name}` : "Mooko home"}
            className="pressable grid size-11 shrink-0 place-items-center rounded-full border bg-white hover:bg-muted"
          >
            <ArrowLeftIcon className="size-5" aria-hidden />
          </Link>
          <p className="font-heading text-lg font-semibold tracking-tight">My profile</p>
        </div>
      </header>

      <main className="safe-px mx-auto grid max-w-xl gap-5 pt-3 pb-12 lg:max-w-5xl lg:grid-cols-2 lg:items-start lg:gap-8">
        <section aria-label="Your profile" className="grid min-w-0 gap-4 rounded-3xl bg-brand-black p-5 text-white lg:sticky lg:top-6">
          <div className="flex items-center gap-3.5 max-[359px]:gap-2.5">
            <span aria-hidden className="relative grid size-14 max-[359px]:size-11 shrink-0 place-items-center rounded-full border-2 border-brand-lime bg-white/10 font-heading text-lg font-semibold">
              {name ? initials(name) : <UserRoundIcon className="size-6" />}
              {toVerify ? <span className="absolute -right-0.5 -bottom-0.5 size-3.5 rounded-full border-2 border-brand-black bg-amber-500" /> : null}
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="font-heading text-[1.375rem] leading-7 font-bold tracking-tight break-words">{name ? `Hi, ${name.split(/\s+/)[0]}` : "Hi there"}</h1>
              {cards ? (
                <p className="text-[0.8125rem] text-white/70">{cards.length ? `${cards.length} stamp ${cards.length === 1 ? "card" : "cards"}` : "No stamp cards yet"}</p>
              ) : null}
            </div>
            {pass ? (
              <button
                type="button"
                onClick={() => openPass(pass.slug)}
                aria-haspopup="dialog"
                className="pressable inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-brand-lime px-4 text-sm font-semibold text-brand-black"
              >
                <QrCodeIcon className="size-4 max-[359px]:hidden" aria-hidden />
                Pass
              </button>
            ) : null}
          </div>
          {cards ? (
            <div className="grid grid-cols-3 divide-x divide-white/15 overflow-hidden rounded-2xl bg-white/[0.06]">
              {stats.map((s, i) => (
                <button key={i} type="button" onClick={() => setTab(s.to)} className="min-w-0 px-1 py-2.5 text-center hover:bg-white/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-lime">
                  <span className={cn("block font-heading text-lg leading-6 font-semibold tabular-nums", i === 0 && s.value > 0 && "text-brand-lime")}>{s.value}</span>
                  <span className="block text-xs text-white/70">{s.label}</span>
                </button>
              ))}
            </div>
          ) : null}
          <Tip tips={tips} />
        </section>

        <div className="grid min-w-0 gap-5">
          <Tabs label="Your profile" items={items} value={tab} onChange={setTab} idBase={idBase} segmented />
          {/* Every panel stays mounted: what is typed in Account survives a look at the cards. */}
          <div {...tabPanelProps(idBase, tab)}>
            {cards ? (
              <div hidden={tab !== "rewards"}>
                <div className="grid gap-5">
                  {toVerify && cards.length ? (
                    <section aria-label="Keep your stamps" className="flex flex-wrap items-center gap-3 rounded-2xl border border-warning/30 bg-warning-container/50 p-4">
                      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-warning/15 text-warning">
                        <MessageCircleIcon className="size-5" />
                      </span>
                      <div className="min-w-44 flex-1">
                        <h2 className="font-heading font-semibold tracking-tight text-balance">Confirm WhatsApp so you don&apos;t lose your stamps</h2>
                        <p className="mt-0.5 text-[0.8125rem] text-muted-foreground">They&apos;re only in this browser for now.</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          jump.current = "me-whatsapp"
                          setTab("account")
                        }}
                        className="pressable h-11 shrink-0 rounded-full bg-brand-black px-5 text-sm font-semibold text-white"
                      >
                        Confirm
                      </button>
                    </section>
                  ) : null}
                  <WalletList cards={cards} onPass={openPass} />
                  <RecentActivity entries={activity} />
                </div>
              </div>
            ) : null}
            <div hidden={tab !== "saved"}>
              <SavedDishes {...saved} />
            </div>
            <div hidden={tab !== "account"}>{account}</div>
          </div>
        </div>
      </main>

      {pass && passOpen ? <CardWatch key={pass.slug} card={pass} onStamp={() => setPassOpen(false)} /> : null}
      <PassSheet pass={pass && passOpen ? { title: `Your pass at ${pass.name}` } : null} live={live} onClose={() => setPassOpen(false)}>
        {withPass.length > 1 ? (
          <div role="group" aria-label="Which café?" className="flex flex-wrap gap-2">
            {withPass.map((c) => (
              <button
                key={c.slug}
                type="button"
                aria-pressed={c.slug === pass?.slug}
                onClick={() => setPassSlug(c.slug)}
                className={cn(
                  "pressable min-h-11 max-w-full truncate rounded-full border px-4 text-sm font-medium",
                  c.slug === pass?.slug ? "border-brand-black bg-brand-black text-white" : "bg-white hover:bg-muted",
                )}
              >
                {c.name}
              </button>
            ))}
          </div>
        ) : null}
      </PassSheet>
    </>
  )
}

/** While the pass is open: notices the stamp staff just added, closes the pass and says so. */
function CardWatch({ card, onStamp }: { card: ProfileCard; onStamp: () => void }) {
  const total = card.offer?.stampsRequired ?? 0
  useCardUpdates(card.slug, card.snapshot, total, (news) => {
    onStamp()
    toast.success(news.full ? `Card full at ${card.name}! Your reward is ready.` : `Stamp added at ${card.name}. ${total - news.stamps} to go.`)
  })
  return null
}

/** One thing worth knowing. With more than one, a tap shows the next. */
function Tip({ tips }: { tips: string[] }) {
  const [at, setAt] = useState(0)
  const mascot = useRef<MascotHandle>(null)
  // Up and looking out: on a line this small its shy pose is hard to make out.
  useEffect(() => mascot.current?.feel(5), [])
  const box = "flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] px-3 py-2 text-left"
  const body = (
    <>
      <Mascot ref={mascot} className="mascot-small pointer-events-none" />
      <span aria-live="polite" className="min-w-0 flex-1 text-[0.8125rem] leading-5 break-words text-white/85">
        {tips[at % tips.length]}
      </span>
    </>
  )
  if (tips.length < 2) return <div className={box}>{body}</div>
  return (
    <button
      type="button"
      onClick={() => {
        setAt((n) => (n + 1) % tips.length)
        mascot.current?.cheer(4)
      }}
      className={cn(box, "pressable hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-lime")}
    >
      {body}
      <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-xs text-brand-lime tabular-nums">
        <span className="sr-only">Next tip, </span>
        {(at % tips.length) + 1}/{tips.length}
      </span>
    </button>
  )
}
