"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { ChevronRightIcon } from "lucide-react"
import { cn } from "cn"
import { stampMood } from "@/components/mascot/engine"
import type { MascotHandle } from "@/components/mascot/mascot"
import { Marked, MascotSays } from "@/components/mascot/says"
import { cardSnapshotAction } from "../actions"
import { teaserText, type CardSnapshot } from "../card-snapshot"
import { CardHead } from "./card-parts"
import { StampGrid } from "./stamp-grid"

/**
 * Guest page: the stamp card, with Mooko sitting on its edge saying how many are left and climbing
 * higher with every stamp. The page is cached for everyone, so it starts as the offer; a guest who
 * already has a card then sees their own stamps.
 */
export function LoyaltyTeaser({
  slug,
  name,
  logoUrl,
  stampsRequired,
  rewardLabel,
  className,
}: {
  slug: string
  name: string
  logoUrl: string | null
  stampsRequired: number
  rewardLabel: string
  className?: string
}) {
  const [card, setCard] = useState<CardSnapshot | null>(null)
  const seen = useRef(0)
  const mascot = useRef<MascotHandle>(null)

  // On opening and on coming back to the page (a stamp may have been added at the counter).
  useEffect(() => {
    let stopped = false
    const load = async () => {
      if (document.visibilityState !== "visible") return
      const result = await cardSnapshotAction({ slug }).catch(() => null)
      if (stopped || !result?.ok || !result.data) return
      const next = result.data
      setCard(next)
      const ready = next.rewards > 0 || next.stamps >= stampsRequired
      mascot.current?.feel(ready ? 5 : stampMood(next.stamps, stampsRequired))
      if (next.stamps > seen.current) mascot.current?.cheer(ready ? "love" : 5, ready ? "gift" : "stamp")
      seen.current = next.stamps
    }
    void load()
    document.addEventListener("visibilitychange", load)
    return () => {
      stopped = true
      document.removeEventListener("visibilitychange", load)
    }
  }, [slug, stampsRequired])

  const filled = Math.min(card?.stamps ?? 0, stampsRequired)
  const text = teaserText({ stampsRequired, rewardLabel }, card)

  return (
    <section aria-label="Your stamps" className={cn("@container", className)}>
      <MascotSays ref={mascot} sleepAfter={45_000}>
        <h2>
          <Marked text={text.title} mark={card?.rewards ? card.reward : rewardLabel} />
        </h2>
      </MascotSays>
      {/* A tap anywhere on the card, stamps included, opens it. */}
      <Link
        href={`/me/card/${slug}`}
        prefetch={false}
        className="pressable relative z-10 grid gap-5 rounded-3xl bg-brand-black p-5 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <CardHead name={name} logoUrl={logoUrl} line={card ? `${filled} of ${stampsRequired} stamps` : "Stamp card"}>
          <span className="flex shrink-0 items-center gap-0.5 rounded-full bg-brand-lime py-1 pr-1.5 pl-3 text-[0.8125rem] leading-5 font-semibold text-brand-black">
            {text.line}
            <ChevronRightIcon className="size-4" aria-hidden />
          </span>
        </CardHead>
        <StampGrid filled={filled} total={stampsRequired} />
      </Link>
    </section>
  )
}
