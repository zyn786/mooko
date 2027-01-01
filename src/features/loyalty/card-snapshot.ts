import type { CardView, PublicOffer } from "@/lib/engines/loyalty"

/** What the guest's open card page compares to notice a stamp or a used reward at the counter. */
export type CardSnapshot = {
  stamps: number
  completedCount: number
  rewards: number
  /** The first waiting reward, by name. */
  reward?: string
  verified: boolean
}

export function toCardSnapshot(view: CardView | null): CardSnapshot | null {
  if (!view?.card) return null
  return {
    stamps: view.card.stamps,
    completedCount: view.card.completedCount,
    rewards: view.rewards.length,
    reward: view.rewards[0]?.label,
    verified: view.verified,
  }
}

export function sameSnapshot(a: CardSnapshot, b: CardSnapshot): boolean {
  return (
    a.stamps === b.stamps && a.completedCount === b.completedCount && a.rewards === b.rewards && a.verified === b.verified
  )
}

/** "Free Coffee" reads as "free Coffee" mid-sentence; null for rewards worded another way ("50% off"). */
const freeReward = (label: string) => (/^free\s/i.test(label) ? `free${label.slice(4)}` : null)

/** The stamp card block on the restaurant page: the offer for everyone, or a guest's own progress. `line` is what a tap on it does. */
export function teaserText(
  offer: { stampsRequired: number; rewardLabel: string },
  card: CardSnapshot | null,
): { title: string; line: string } {
  const free = freeReward(offer.rewardLabel)
  if (!card) {
    return {
      title: free ? `${offer.stampsRequired} stamps to your ${free}` : `${offer.stampsRequired} stamps: ${offer.rewardLabel}`,
      line: "Get my card",
    }
  }
  if (card.rewards > 1) return { title: `Your ${card.rewards} rewards are ready!`, line: "Claim my rewards" }
  if (card.rewards === 1) {
    const mine = card.reward ? freeReward(card.reward) : null
    return {
      title: mine ? `Your ${mine} is ready!` : `Your reward is ready${card.reward ? `: ${card.reward}` : "!"}`,
      line: "Claim my reward",
    }
  }
  // The owner may have lowered the number since; the card itself never shows more than full.
  const stamps = Math.min(card.stamps, offer.stampsRequired)
  const left = offer.stampsRequired - stamps
  const line = "See my stamps"
  if (left === 0) return { title: "Your card is full", line }
  return { title: free ? `${left} more to your ${free}` : `${left} more ${left === 1 ? "stamp" : "stamps"}: ${offer.rewardLabel}`, line }
}

/** The new stamp to celebrate, or null when nothing was earned (a reward was used, stamps expired). */
export type Celebration = { stamps: number; full: boolean }
export function celebrationOf(before: CardSnapshot, after: CardSnapshot, required: number): Celebration | null {
  // A full card starts again from 0, so the last stamp is shown on the card it completed.
  if (after.completedCount > before.completedCount) return { stamps: required, full: true }
  if (after.completedCount === before.completedCount && after.stamps > before.stamps) {
    return { stamps: Math.min(after.stamps, required), full: false }
  }
  return null
}

/** What Mooko says on the stamp card page. `offer` is null while the card is paused. */
export function cardSays(offer: PublicOffer | null, card: CardSnapshot | null, offline: boolean): string {
  if (offline) return "No connection. Your stamps are safe"
  if (!offer) return card?.rewards ? teaserText({ stampsRequired: 1, rewardLabel: "" }, card).title : "The stamp card is paused. You keep your stamps"
  if (card && !card.rewards && card.stamps === 0) {
    return offer.template === "visit" ? "Hi! Your first stamp is one visit away" : "Hi! Your card is ready for its first stamp"
  }
  return teaserText(offer, card).title
}

/** The owner's own rules, in words. */
export function howToEarn(offer: PublicOffer, tableOrders: boolean): string {
  const each = offer.template === "buy_x" && offer.itemLabel ? `${offer.itemLabel.replace(/s$/, "")} you buy` : "visit"
  return `You get 1 stamp per ${each}. Show your code at the counter after you order.${
    tableOrders ? " Ordered from your table? That order gives 1 stamp once it’s paid." : ""
  }`
}

/** Stamps per row: even rows where possible, never so many that they get hard to tap. */
export function stampColumns(total: number): number {
  if (total <= 4) return 4
  if (total === 6 || total === 9) return 3
  if (total % 5 === 0) return 5
  return total % 4 === 0 ? 4 : 5
}

const calendarDay = (date: Date, timeZone: string) =>
  Date.parse(new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date))

/** "Use by 31 January", in the last week "3 days left", at the end "Last day today". */
export function expiryText(redeemBy: string, now: Date, timeZone: string): { text: string; soon: boolean } {
  const until = new Date(redeemBy)
  const days = Math.round((calendarDay(until, timeZone) - calendarDay(now, timeZone)) / 86_400_000)
  if (days > 7) return { text: `Use by ${until.toLocaleDateString("en-PK", { day: "numeric", month: "long", timeZone })}`, soon: false }
  return { text: days <= 0 ? "Last day today" : `${days} ${days === 1 ? "day" : "days"} left`, soon: true }
}

/** "Today · 2:15 pm" or "29 Dec · 2:15 pm". */
export function stampedAt(iso: string, now: Date, timeZone: string): string {
  const at = new Date(iso)
  const time = at.toLocaleTimeString("en-PK", { hour: "numeric", minute: "2-digit", hour12: true, timeZone })
  const today = calendarDay(at, timeZone) === calendarDay(now, timeZone)
  return `${today ? "Today" : at.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone })} · ${time}`
}
