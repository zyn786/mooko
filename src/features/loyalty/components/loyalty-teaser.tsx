"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { ChevronRightIcon, StampIcon } from "lucide-react"
import { cn } from "cn"
import { cardSnapshotAction } from "../actions"
import { teaserText, type CardSnapshot } from "../card-snapshot"

/**
 * Guest page: the restaurant's stamp card offer, linking to the guest's card. The page is cached for
 * everyone, so it starts as the offer; a guest who already has a card then sees their own progress.
 */
export function LoyaltyTeaser({
  slug,
  headline,
  stampsRequired,
  rewardLabel,
  className,
}: {
  slug: string
  headline: string
  stampsRequired: number
  rewardLabel: string
  className?: string
}) {
  const [card, setCard] = useState<CardSnapshot | null>(null)

  // On opening and on coming back to the page (a stamp may have been added at the counter).
  useEffect(() => {
    let stopped = false
    const load = async () => {
      if (document.visibilityState !== "visible") return
      const result = await cardSnapshotAction({ slug }).catch(() => null)
      if (!stopped && result?.ok && result.data) setCard(result.data)
    }
    void load()
    document.addEventListener("visibilitychange", load)
    return () => {
      stopped = true
      document.removeEventListener("visibilitychange", load)
    }
  }, [slug])

  const text = teaserText({ headline, stampsRequired, rewardLabel }, card)
  const filled = card?.stamps ?? 0

  return (
    <Link
      href={`/me/card/${slug}`}
      prefetch={false}
      className={cn("pressable block space-y-3 rounded-2xl bg-brand-black px-4 py-3.5 text-white", className)}
    >
      <span className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-lime text-brand-black">
          <StampIcon className="size-5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-semibold text-white/70">{text.label}</span>
          <span className="block font-semibold break-words">{text.title}</span>
        </span>
        <ChevronRightIcon className="size-5 shrink-0 text-white/70" aria-hidden />
      </span>
      {/* One segment per stamp: fits 2 to 30 stamps on one line at 320px. */}
      <span className="flex gap-1" aria-hidden>
        {Array.from({ length: stampsRequired }, (_, i) => (
          <span key={i} className={cn("h-2 min-w-0 flex-1 rounded-full", i < filled ? "bg-brand-lime" : "bg-white/20")} />
        ))}
      </span>
      <span className="block text-xs text-white/70 tabular-nums">{text.detail}</span>
    </Link>
  )
}
