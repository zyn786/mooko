import type { CardView } from "@/lib/engines/loyalty"

/** What the guest's open card page compares to notice a stamp or a used reward at the counter. */
export type CardSnapshot = { stamps: number; completedCount: number; rewards: number; verified: boolean }

export function toCardSnapshot(view: CardView | null): CardSnapshot | null {
  if (!view?.card) return null
  return {
    stamps: view.card.stamps,
    completedCount: view.card.completedCount,
    rewards: view.rewards.length,
    verified: view.verified,
  }
}

export function sameSnapshot(a: CardSnapshot, b: CardSnapshot): boolean {
  return (
    a.stamps === b.stamps && a.completedCount === b.completedCount && a.rewards === b.rewards && a.verified === b.verified
  )
}

/** The stamp card block on the restaurant page: the offer for everyone, or a guest's own progress. */
export function teaserText(
  offer: { headline: string; stampsRequired: number; rewardLabel: string },
  card: CardSnapshot | null,
): { label: string; title: string; detail: string } {
  if (!card) return { label: "Loyalty card", title: offer.headline, detail: `Collect ${offer.stampsRequired} stamps` }
  const label = "Your stamp card"
  // The owner may have lowered the number since; the card itself never shows more than full.
  const stamps = Math.min(card.stamps, offer.stampsRequired)
  const detail = `${stamps} of ${offer.stampsRequired} stamps`
  if (card.rewards > 0) {
    return { label, title: card.rewards === 1 ? "You have a reward to use" : `You have ${card.rewards} rewards to use`, detail }
  }
  const left = offer.stampsRequired - stamps
  if (left === 0) return { label, title: "Your card is full", detail }
  return { label, title: `${left} more ${left === 1 ? "stamp" : "stamps"}: ${offer.rewardLabel}`, detail }
}

/** The good news to announce, or null when the change needs no message (a reward was used, stamps expired). */
export function snapshotNews(before: CardSnapshot, after: CardSnapshot): string | null {
  if (after.completedCount > before.completedCount) return "Card full! Your reward is ready."
  if (after.completedCount === before.completedCount && after.stamps > before.stamps) return "Stamp added."
  return null
}
