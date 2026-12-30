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

/** The good news to announce, or null when the change needs no message (a reward was used, stamps expired). */
export function snapshotNews(before: CardSnapshot, after: CardSnapshot): string | null {
  if (after.completedCount > before.completedCount) return "Card full! Your reward is ready."
  if (after.completedCount === before.completedCount && after.stamps > before.stamps) return "Stamp added."
  return null
}
