import type { MenuTag } from "./tags"

/*
 * Guest menu: price chips, "Help me choose" and "You might also like". Pure and client-safe. Works
 * from what every menu has (category, price, tags, featured), so owners have nothing extra to fill in.
 */

type Pick = {
  id: string
  categoryId: string
  priceMinor: number
  isAvailable: boolean
  isFeatured: boolean
  imageUrl: string | null
  tags: readonly MenuTag[]
}

/** Round prices people think in (major units); every supported currency has two decimals. */
const ROUND = [5, 10, 20, 50, 100, 200, 300, 500, 800, 1000, 1500, 2000, 3000, 5000, 10000].map((n) => n * 100)

/** Share of prices under a cap; caps that would show nearly everything or nothing are no help. */
function usefulCaps(prices: readonly number[]) {
  return ROUND.map((cap) => ({ cap, share: prices.filter((p) => p < cap).length / prices.length })).filter(
    (c) => c.share >= 0.15 && c.share <= 0.85,
  )
}

function closest(caps: { cap: number; share: number }[], share: number): number | null {
  let best: { cap: number; share: number } | null = null
  for (const c of caps) if (!best || Math.abs(c.share - share) < Math.abs(best.share - share)) best = c
  return best?.cap ?? null
}

/** The "Under PKR 1,000" filter: the round price nearest the middle of this menu, or null. */
export function priceCap(prices: readonly number[]): number | null {
  return prices.length ? closest(usefulCaps(prices), 0.5) : null
}

/** Up to two budgets for "Help me choose", low to high. */
export function budgetCaps(prices: readonly number[]): number[] {
  if (!prices.length) return []
  const caps = usefulCaps(prices)
  return [...new Set([closest(caps, 1 / 3), closest(caps, 2 / 3)])]
    .filter((c): c is number => c !== null)
    .sort((a, b) => a - b)
}

/** null = no preference for that step. */
export type Answers = { categoryId?: string | null; tag?: MenuTag | null; cap?: number | null }

/** Dishes in stock that fit every answer. */
export function fitting<T extends Pick>(items: readonly T[], a: Answers): T[] {
  return items.filter(
    (i) =>
      i.isAvailable &&
      (!a.categoryId || i.categoryId === a.categoryId) &&
      (!a.tag || i.tags.includes(a.tag)) &&
      (!a.cap || i.priceMinor < a.cap),
  )
}

/** The top fitting dishes: the café's featured ones first, then the menu's own order. */
export function recommend<T extends Pick>(items: readonly T[], a: Answers, max = 3): T[] {
  return [...fitting(items, a)].sort((x, y) => Number(y.isFeatured) - Number(x.isFeatured)).slice(0, max)
}

/** Other dishes in stock: from another category, featured and with a photo first. */
export function alsoLike<T extends Pick>(items: readonly T[], item: Pick, max = 3): T[] {
  const score = (i: Pick) => (i.categoryId !== item.categoryId ? 4 : 0) + (i.isFeatured ? 2 : 0) + (i.imageUrl ? 1 : 0)
  return items
    .filter((i) => i.isAvailable && i.id !== item.id)
    .sort((a, b) => score(b) - score(a))
    .slice(0, max)
}

/** Saved dish ids from this browser's storage; anything malformed reads as none. */
export function parseFavourites(raw: string): string[] {
  try {
    const v: unknown = JSON.parse(raw)
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []
  } catch {
    return []
  }
}
