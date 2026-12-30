import { TASTES, type Kind, type Taste } from "./dish-facts"

/*
 * Guest menu: price chips, "Help me choose" and "You might also like". Pure and client-safe. Works
 * from what every menu has (names, descriptions, prices, featured; see dish-facts.ts), so owners have
 * nothing extra to fill in.
 */

type Pick = {
  id: string
  categoryId: string
  priceMinor: number
  isAvailable: boolean
  isFeatured: boolean
  imageUrl: string | null
}

/** A dish with what its words say about it (`dishFacts`). */
export type Dish = Pick & { kind: Kind; tastes: ReadonlySet<Taste>; named: ReadonlySet<Taste>; morning: boolean }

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

/** Missing = not asked yet, null = no preference. The mood is a category, a kind or `combo`: a drink with a bite. */
export type Answers = { categoryId?: string; kind?: Kind; combo?: boolean; taste?: Taste | null; cap?: number | null }

/** Dishes in stock that fit every answer. */
export function fitting<T extends Dish>(items: readonly T[], a: Answers): T[] {
  return items.filter(
    (i) =>
      i.isAvailable &&
      (!a.categoryId || i.categoryId === a.categoryId) &&
      (!a.kind || i.kind === a.kind) &&
      (!a.taste || i.tastes.has(a.taste)) &&
      (!a.cap || i.priceMinor < a.cap),
  )
}

/** One from each group in turn, keeping the order inside a group. */
function takeTurns<T>(list: readonly T[], group: (item: T) => string): T[] {
  const seen = new Map<string, number>()
  return list
    .map((item) => {
      const turn = seen.get(group(item)) ?? 0
      seen.set(group(item), turn + 1)
      return { item, turn }
    })
    .sort((x, y) => x.turn - y.turn)
    .map((x) => x.item)
}

const KINDS: Kind[] = ["food", "drink", "sweet"]

/**
 * The fitting dishes, best first: the guest's favourites, dishes named after the wish ("Chicken
 * Tacos" before a salad with chicken), what the café features, dishes with a photo, the menu's own
 * order. Within a kind, categories take turns; without any mood it is food, a drink, a sweet, and again.
 */
export function rankPicks<T extends Dish>(items: readonly T[], a: Answers, favourites: ReadonlySet<string> = new Set()): T[] {
  const score = (i: Dish) =>
    (favourites.has(i.id) ? 8 : 0) + (a.taste && i.named.has(a.taste) ? 4 : 0) + (i.isFeatured ? 2 : 0) + (i.imageUrl ? 1 : 0)
  const ranked = fitting(items, a).sort((x, y) => score(y) - score(x))
  if (a.categoryId) return ranked
  // With a wish, how well a dish matches it matters more than variety.
  const spread = a.taste ? ranked : takeTurns(ranked, (i) => i.categoryId)
  if (a.kind) return spread
  return takeTurns([...spread].sort((x, y) => KINDS.indexOf(x.kind) - KINDS.indexOf(y.kind)), (i) => i.kind)
}

/** The `turn`-th group of `size`; starts over at the end, so a group is never short without need. */
export function round<T>(list: readonly T[], turn: number, size: number): T[] {
  if (list.length <= size) return [...list]
  return Array.from({ length: size }, (_, i) => list[(turn * size + i) % list.length]!)
}

/** Three dishes across the menu: something to eat, to drink and something sweet, new ones every turn. */
export function surprise<T extends Dish>(ranked: readonly T[], turn: number): T[] {
  const lists = KINDS.map((kind) => ranked.filter((i) => i.kind === kind)).filter((list) => list.length > 0)
  if (!lists.length) return []
  // With fewer kinds, the first ones give a second dish.
  const picks = [0, 1, 2].map((slot) => {
    const list = lists[slot % lists.length]!
    const perTurn = Math.ceil((3 - (slot % lists.length)) / lists.length)
    return list[(turn * perTurn + Math.floor(slot / lists.length)) % list.length]!
  })
  return [...new Set(picks)]
}

/** How many dishes (or pairs) fit the answers so far. */
export function countFor(items: readonly Dish[], a: Answers): number {
  return a.combo ? comboPairs(items, a).length : fitting(items, a).length
}

/** Tastes that find something and leave something out. For a pair they are about the bite. */
export function tastesToAsk(items: readonly Dish[], a: Answers): Taste[] {
  const open = { ...a, taste: null }
  const all = countFor(items, open)
  return TASTES.filter((taste) => {
    if (a.combo && (taste === "hot" || taste === "iced")) return false
    const n = countFor(items, { ...open, taste })
    return n > 0 && n < all
  })
}

/** Budgets that make sense for the other answers (a coffee, a pizza and a pair differ). */
export function capsToAsk(items: readonly Dish[], a: Answers): number[] {
  const open = { ...a, cap: null }
  return budgetCaps(a.combo ? comboPairs(items, open).map((p) => p.totalMinor) : fitting(items, open).map((i) => i.priceMinor))
}

export type Question = "mood" | "taste" | "cap"

/** What to ask next; null when the choice is small enough to show, or nothing would narrow it. */
export function nextQuestion(items: readonly Dish[], a: Answers): Question | null {
  const mood = a.categoryId !== undefined || a.kind !== undefined || a.combo !== undefined
  if (!mood && new Set(fitting(items, {}).map((i) => i.categoryId)).size > 1) return "mood"
  if (countFor(items, a) <= (a.combo ? 1 : 3)) return null
  if (a.taste === undefined && tastesToAsk(items, a).length) return "taste"
  if (a.cap === undefined && capsToAsk(items, a).length) return "cap"
  return null
}

export type Pair<T> = { drink: T; bite: T; totalMinor: number }

/**
 * Every drink with everything to eat that fits. Pairs that suit each other come first (a hot drink with
 * breakfast or a sweet, an iced one with other food), then featured ones, then the menu's own order.
 * The taste is about the bite; the budget covers both.
 */
export function comboPairs<T extends Dish>(items: readonly T[], a: Answers): Pair<T>[] {
  const bites = fitting(items, { taste: a.taste }).filter((i) => i.kind !== "drink")
  return fitting(items, { kind: "drink" })
    .flatMap((drink) => bites.map((bite) => ({ drink, bite, totalMinor: drink.priceMinor + bite.priceMinor })))
    .filter((p) => !a.cap || p.totalMinor < a.cap)
    .map((pair) => ({ pair, score: pairScore(pair) }))
    .sort((x, y) => y.score - x.score)
    .map((x) => x.pair)
}
function pairScore({ drink, bite }: Pair<Dish>) {
  const suits = drink.tastes.has(bite.kind === "sweet" || bite.morning ? "hot" : "iced")
  return (suits ? 4 : 0) + Number(drink.isFeatured) + Number(bite.isFeatured)
}

/** The first pairs to show one after another: each time another drink and another bite, if there are. */
export function variedPairs<T extends Dish>(pairs: readonly Pair<T>[], max = 8): Pair<T>[] {
  const left = [...pairs]
  const shown: Pair<T>[] = []
  while (left.length && shown.length < max) {
    const last = shown.at(-1)
    const used = new Map<string, number>()
    for (const p of shown) for (const { id } of [p.drink, p.bite]) used.set(id, (used.get(id) ?? 0) + 1)
    const cost = (p: Pair<T>) =>
      [p.drink, p.bite].reduce((n, { id }) => n + (used.get(id) ?? 0) + (id === last?.drink.id || id === last?.bite.id ? max : 0), 0)
    const best = left.reduce((low, p, i) => (cost(p) < cost(left[low]!) ? i : low), 0)
    shown.push(...left.splice(best, 1))
  }
  return shown
}
/**
 * Other dishes in stock to go with this one: something to eat with a drink and the other way round,
 * then other categories, featured and with a photo. For a sold-out dish: the same kind first.
 */
export function alsoLike<T extends Pick>(items: readonly T[], item: Pick, drinks: ReadonlySet<string> = new Set(), max = 3): T[] {
  const score = (i: Pick) => {
    const same = i.categoryId === item.categoryId
    const goesWith = item.isAvailable ? !same && drinks.has(i.categoryId) !== drinks.has(item.categoryId) : same
    return (goesWith ? 8 : 0) + (same ? 0 : 4) + (i.isFeatured ? 2 : 0) + (i.imageUrl ? 1 : 0)
  }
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
