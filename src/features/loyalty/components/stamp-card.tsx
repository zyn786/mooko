"use client"

import Link from "next/link"
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react"
import { CoffeeIcon, GiftIcon, MessageCircleIcon, QrCodeIcon, Share2Icon, WifiOffIcon } from "lucide-react"
import { cn } from "cn"
import { MOODS, stampMood } from "@/components/mascot/engine"
import type { MascotHandle } from "@/components/mascot/mascot"
import { MascotSays } from "@/components/mascot/says"
import type { PublicOffer } from "@/lib/engines/loyalty"
import { cardSays, stampColumns, teaserText, type CardSnapshot, type Celebration } from "../card-snapshot"
import { useCardUpdates } from "../use-card-updates"
import { useLiveCode } from "../use-live-code"
import { CardHead, CardHeader, CardLayout, ICON_BUTTON, RewardRow } from "./card-parts"
import { MiniStamps } from "./mini-stamps"
import { CodePanel, PassSheet, type Pass } from "./pass"
import { ShareCardSheet, type ShareData } from "./share-card"
import { StampCelebration } from "./stamp-celebration"

export type WaitingReward = { id: string; label: string; expiry: { text: string; soon: boolean } }
/** `when` is already in the restaurant's time. */
export type StampEntry = { number: number; when: string; from: "order" | "counter" }

const watchOnline = (change: () => void) => {
  window.addEventListener("online", change)
  window.addEventListener("offline", change)
  return () => {
    window.removeEventListener("online", change)
    window.removeEventListener("offline", change)
  }
}
const LIME = "pressable inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-lime px-6 font-semibold text-brand-black"
const OUTLINE = "pressable inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-white/30 px-6 font-semibold"
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-lime"
const from = (s: StampEntry) => (s.from === "order" ? "Table order" : "At the counter")

/** A guest's own stamp card: the stamps, the code for the counter, rewards and what was earned when. */
export function StampCard({
  restaurant,
  offer,
  card,
  rewards,
  stamps,
  how,
  canVerify,
  notice,
  extraRewards,
  children,
}: {
  restaurant: { slug: string; name: string; place: string | null; logoUrl: string | null }
  offer: PublicOffer | null
  card: CardSnapshot
  rewards: WaitingReward[]
  /** Newest first. */
  stamps: StampEntry[]
  how: string | null
  /** WhatsApp is set up, so an unverified guest can confirm their number. */
  canVerify: boolean
  /** An order still being made. */
  notice?: ReactNode
  /** Perks that aren't earned yet. */
  extraRewards?: ReactNode
  /** Under the card: saving it, notifications. */
  children?: ReactNode
}) {
  const online = useSyncExternalStore(watchOnline, () => navigator.onLine, () => true)
  const [selected, setSelected] = useState<number | null>(null)
  const [pass, setPass] = useState<Pass | null>(null)
  const [news, setNews] = useState<Celebration | null>(null)
  const [share, setShare] = useState<ShareData | null>(null)
  const mascot = useRef<MascotHandle>(null)

  const total = offer?.stampsRequired ?? 0
  const filled = Math.min(card.stamps, total)
  const reward = rewards[0]
  // With a usable reward waiting, its code comes first and the stamps shrink.
  const panel = !!reward && card.verified && online
  const version = `${card.stamps}.${card.completedCount}.${card.rewards}`
  const live = useLiveCode(restaurant.slug, panel || pass !== null, version)

  useCardUpdates(restaurant.slug, card, total, (next) => {
    setPass(null)
    setSelected(null)
    setShare(null)
    setNews(next)
  })

  useEffect(() => {
    mascot.current?.feel(!online ? 3 : reward ? 5 : total ? stampMood(filled, total) : MOODS[4])
  }, [online, reward, filled, total])

  // The card as a picture: the stamps just celebrated, else the ones on the card now.
  const picture = (at: Celebration): ShareData => ({
    slug: restaurant.slug,
    restaurant: restaurant.name,
    place: restaurant.place,
    logoUrl: restaurant.logoUrl,
    stamps: at.stamps,
    total,
    line: at.full
      ? `I earned: ${offer?.rewardLabel ?? ""}`
      : at.stamps === 0
        ? "Collecting my first stamp"
        : teaserText(offer!, { ...card, stamps: at.stamps, rewards: 0 }).title.replace("to your", "to my"),
  })
  const openPass = () => setPass({ title: "Your pass" })

  const detail = () => {
    if (selected === null || !offer) return null
    if (selected >= filled) {
      return selected === total - 1 ? `Collect ${total} stamps for: ${offer.rewardLabel}` : `Stamp ${selected + 1} is still to come`
    }
    // The newest stamp with this number is the one on the card now.
    const entry = stamps.find((s) => s.number === selected + 1)
    return entry ? `Stamp ${entry.number} · ${from(entry)} · ${entry.when}` : `Stamp ${selected + 1} · ${restaurant.name}`
  }

  const actions = panel ? (
    <p className="text-center text-[0.8125rem] text-white/70">Show the code to staff. They confirm before the reward is used.</p>
  ) : (
    <>
      {reward && !card.verified && canVerify ? (
        <Link href="/me" className={cn(LIME, FOCUS)}>
          <MessageCircleIcon className="size-5" aria-hidden />
          Confirm WhatsApp to use it
        </Link>
      ) : null}
      {offer || (reward && card.verified) ? (
        <button
          type="button"
          onClick={openPass}
          disabled={!online}
          aria-haspopup="dialog"
          className={cn(reward && !card.verified && canVerify ? OUTLINE : LIME, FOCUS, "disabled:opacity-60")}
        >
          <QrCodeIcon className="size-5" aria-hidden />
          Show my pass
        </button>
      ) : null}
    </>
  )

  return (
    <>
      <CardHeader
        slug={restaurant.slug}
        name={restaurant.name}
        place={restaurant.place}
        action={
          offer ? (
            <button type="button" onClick={() => setShare(picture({ stamps: filled, full: false }))} aria-haspopup="dialog" aria-label="Share my card" className={ICON_BUTTON}>
              <Share2Icon className="size-5" aria-hidden />
            </button>
          ) : null
        }
      />
      <CardLayout
        card={
          <>
            {notice}
            <div className="@container">
              <MascotSays ref={mascot} sleepAfter={45_000}>
                <h2 aria-live="polite">{cardSays(offer, card, !online)}</h2>
              </MascotSays>
              <section aria-label="Your stamp card" className="relative z-10 grid gap-5 rounded-3xl bg-brand-black p-5 text-white">
                <CardHead name={restaurant.name} logoUrl={restaurant.logoUrl} line={card.completedCount ? `${card.completedCount} ${card.completedCount === 1 ? "card" : "cards"} filled` : "Stamp card"}>
                  {offer ? (
                    <span className="shrink-0 rounded-full bg-brand-lime px-2.5 py-0.5 text-xs font-semibold text-brand-black tabular-nums">
                      {filled} / {total}
                    </span>
                  ) : null}
                </CardHead>
                {panel ? (
                  <>
                    <CodePanel live={live} title={reward.label} onOpen={() => setPass({ title: reward.label, expiry: reward.expiry })} />
                    {offer ? (
                      <div>
                        <p className="sr-only">
                          {filled} of {total} stamps
                        </p>
                        <MiniStamps stamps={filled} total={total} />
                      </div>
                    ) : null}
                  </>
                ) : offer ? (
                  <div className="grid gap-4">
                    <div
                      role="group"
                      aria-label={`${filled} of ${total} stamps collected`}
                      className="grid gap-3"
                      style={{ gridTemplateColumns: `repeat(${stampColumns(total)}, minmax(0, 1fr))` }}
                    >
                      {Array.from({ length: total }, (_, i) => {
                        const on = i < filled
                        const last = i === total - 1
                        return (
                          <button
                            key={i}
                            type="button"
                            aria-pressed={selected === i}
                            aria-label={on ? `Stamp ${i + 1}, collected` : last ? `Reward, stamp ${total}` : `Stamp ${i + 1}, empty`}
                            onClick={() => setSelected(selected === i ? null : i)}
                            style={{ "--i": i } as CSSProperties}
                            className={cn(
                              "pressable grid aspect-square place-items-center rounded-full border text-[0.8125rem] font-medium tabular-nums [&_svg]:size-5",
                              FOCUS,
                              on
                                ? "pop border-brand-lime bg-brand-lime text-brand-black"
                                : i === filled
                                  ? "border-brand-lime text-brand-lime"
                                  : "border-dashed border-white/30 text-white/70",
                              selected === i && "ring-2 ring-white ring-offset-2 ring-offset-brand-black",
                            )}
                          >
                            {last ? <GiftIcon aria-hidden /> : on ? <CoffeeIcon aria-hidden /> : i + 1}
                          </button>
                        )
                      })}
                    </div>
                    <p role="status" className="rounded-xl bg-white/10 px-3 py-2 text-center text-[0.8125rem] break-words text-white/80 empty:hidden">
                      {detail()}
                    </p>
                  </div>
                ) : card.stamps > 0 ? (
                  <p className="text-[0.9375rem] text-white/80">
                    {card.stamps} {card.stamps === 1 ? "stamp" : "stamps"} on your card. {restaurant.name} has paused it for now.
                  </p>
                ) : null}
                {online ? null : (
                  <p className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-2.5">
                    <WifiOffIcon className="size-5 shrink-0" aria-hidden />
                    <span>
                      <span className="block text-[0.9375rem] font-semibold">You&apos;re offline</span>
                      <span className="block text-[0.8125rem] text-white/70">Your pass needs a connection. Ask staff for the Wi-Fi.</span>
                    </span>
                  </p>
                )}
                <div className="grid gap-2 empty:hidden">{actions}</div>
              </section>
            </div>
            {children}
          </>
        }
        rewards={
          <>
            {rewards.map((r) => (
              <RewardRow
                key={r.id}
                title={r.label}
                note={<span className={cn(r.expiry.soon && "font-semibold text-warning")}>{r.expiry.text}</span>}
                ready
              >
                {card.verified ? (
                  <button
                    type="button"
                    disabled={!online}
                    onClick={() => setPass({ title: r.label, expiry: r.expiry })}
                    aria-haspopup="dialog"
                    aria-label={`Use ${r.label}`}
                    className="pressable h-11 shrink-0 rounded-full bg-brand-black px-4 text-[0.8125rem] font-semibold text-white disabled:opacity-60"
                  >
                    Use
                  </button>
                ) : (
                  <span className="shrink-0 rounded-full bg-brand-lime px-2.5 py-0.5 text-xs font-semibold text-brand-black">Ready</span>
                )}
              </RewardRow>
            ))}
            {offer ? <RewardRow title={offer.rewardLabel} note={`With ${total} stamps`} progress={filled / total} badge={`${filled} / ${total}`} /> : null}
            {extraRewards}
          </>
        }
        ready={rewards.length}
        joined
        how={how}
        recent={
          <ul className="divide-y rounded-2xl border bg-white">
            {stamps.length ? (
              stamps.slice(0, 5).map((s) => (
                <li key={`${s.when}${s.number}`} className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="min-w-0">
                    <span className="block font-heading font-semibold tracking-tight">{from(s)}</span>
                    <span className="block text-[0.8125rem] text-muted-foreground">{s.when}</span>
                  </span>
                  <span className="shrink-0 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">+1 stamp</span>
                </li>
              ))
            ) : (
              <li className="px-4 py-6 text-center text-[0.9375rem] text-muted-foreground">Your first stamp will show up here.</li>
            )}
          </ul>
        }
      />
      <PassSheet pass={pass} live={live} onClose={() => setPass(null)} />
      <ShareCardSheet data={share} onClose={() => setShare(null)} />
      {news && offer ? (
        <StampCelebration
          news={news}
          total={total}
          title={
            news.full
              ? `Card full! ${teaserText(offer, { ...card, rewards: 1, reward: offer.rewardLabel }).title}`
              : teaserText(offer, { ...card, stamps: news.stamps, rewards: 0 }).title
          }
          onClose={() => setNews(null)}
          onShare={() => {
            setNews(null)
            setShare(picture(news))
          }}
        />
      ) : null}
    </>
  )
}
