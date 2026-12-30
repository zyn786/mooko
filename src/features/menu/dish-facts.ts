import type { MenuTag } from "./tags"

/*
 * What a dish is, read from the menu's own words, for "Help me choose" and "Goes well with". Owners
 * don't fill in drinks, main ingredient or hot/iced, but nearly every menu says it in the names and
 * descriptions. Only words that are there count; vegetarian is never guessed (only the owner's tag).
 */

export type Kind = "food" | "drink" | "sweet"
export const TASTES = ["veg", "spicy", "chicken", "beef", "mutton", "seafood", "chocolate", "fruity", "hot", "iced"] as const
export type Taste = (typeof TASTES)[number]

export const TASTE_LABEL: Record<Taste, string> = {
  veg: "Vegetarian",
  spicy: "Spicy",
  chicken: "Chicken",
  beef: "Beef",
  mutton: "Mutton",
  seafood: "Seafood",
  chocolate: "Chocolate",
  fruity: "Fruity",
  hot: "Hot",
  iced: "Iced",
}

const fold = (text: string) => text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()

const KIND_WORDS: Record<Kind, RegExp> = {
  drink:
    /\b(coffee|espresso|americano|latte|cappuccino|mocha|macchiato|tea|chai|kahwa|patti|drink|beverage|refresher|refreshment|juice|shake|milkshake|smoothie|mocktail|lassi|sharbat|soda|brew|cooler|slush|frappe|matcha|mojito|lemonade|water)s?\b/g,
  sweet:
    /\b(\w*cake|dessert|sweet|cookie|brownie|waffle|french toast|ice cream|gelato|donut|doughnut|pastry|pastrie|mithai|kheer|halwa|kulfi|sundae|pudding|tiramisu)s?\b/g,
  food: /\b(snack|bread|sandwich|sandwiche|breakfast|brunch|platter|food|bite|bakery|starter|main|soup|salad|fries|sweet corn|sweet potato|fish cake|crab cake|burger|pizza|pasta|karahi|bbq|roll|wrap)s?\b/g,
}

/** The kind of the last telling word ("Coffee Cakes" are cakes); null when no word tells. */
function byName(name: string): Kind | null {
  let found: { kind: Kind; start: number; end: number } | null = null
  for (const kind of ["drink", "sweet", "food"] as const) {
    for (const m of name.matchAll(KIND_WORDS[kind])) {
      const start = m.index
      const end = start + m[0].length
      // Later wins; where two overlap, the longer one ("fish cake", not "cake").
      const overlap = found && start < found.end && end > found.start
      if (!found || (overlap ? end - start > found.end - found.start : end > found.end)) found = { kind, start, end }
    }
  }
  return found?.kind ?? null
}

/** Drinks, sweets or food: from the category's name, else (or for "Cakes & Coffee") from most of its dishes. */
export function kindOf(category: string, dishes: readonly string[]): Kind {
  const kinds = new Set(fold(category).split(/&|\+|,|\/|\band\b/).map(byName).filter((k) => k !== null))
  if (kinds.size === 1) return [...kinds][0]!
  const votes = dishes.map((d) => byName(fold(d)))
  const most = (["drink", "sweet"] as const).find((k) => votes.filter((v) => v === k).length > dishes.length / 2)
  return most ?? (dishes.length ? "food" : (byName(fold(category)) ?? "food"))
}

/** Water, add-ons and sauces: on the menu, but no answer to "what should I have?". */
export function isExtra(name: string, category: string): boolean {
  return /\bwater\b/.test(fold(name)) || /^extra\b/.test(fold(name)) || /\b(add[- ]?ons?|extras?|toppings?|sauces|dips)\b/.test(fold(category))
}

const WORDS: Record<Exclude<Taste, "veg" | "hot" | "iced">, RegExp> = {
  spicy: /\b(spicy|chill?i(es|s)?|jalapenos?|sriracha|hot sauce|cajun)\b/,
  chicken: /\bchicken\b/,
  beef: /\b(beef|veal)/,
  mutton: /\b(mutton|lamb)\b/,
  seafood: /\b(seafood|fish|salmon|tuna|prawns?|shrimps?|crab|lobster|calamari)\b/,
  chocolate: /\b(chocolate|cocoa|nutella|brownies?|fudge|mocha)\b/,
  fruity: /\b(strawberry|raspberry|blueberry|berry|berries|mango|peach|apple|bananas?|banoffee|lemon|lemonade|lime|orange|pineapple|watermelon|pomegranate|passion ?fruit|lychee|fruits?)\b/,
}
const ASKED: Record<Kind, readonly (keyof typeof WORDS)[]> = {
  food: ["spicy", "chicken", "beef", "mutton", "seafood"],
  sweet: ["chocolate", "fruity"],
  drink: ["fruity"],
}
/** "Without chicken", "not spicy", "beef-free", "plant-based chicken": words that say what it is not. */
const NOT = /\b(no|not|non|without|vegan|meatless|mock|plant[- ]based)[ -]\w+|\b\w+[- ]free\b/g
const ICED = /\b(iced?|cold|chilled|frappes?|coolers?|slush\w*|smoothies?|\w*shakes?|refreshers?|lemonades?|juices?|mojitos?)\b/
const HOT = /\b(hot|steamed|tea|teas|chai|kahwa)\b/

type Facts = {
  kind: Kind
  tastes: ReadonlySet<Taste>
  /** Tastes the name itself says: a stronger match than one ingredient in the description. */
  named: ReadonlySet<Taste>
  /** Breakfast: goes with a hot drink. */
  morning: boolean
}

export function dishFacts(
  dish: { name: string; description: string | null; tags: readonly MenuTag[] },
  category: string,
  kind: Kind,
): Facts {
  const name = fold(dish.name).replace(NOT, " ")
  const all = `${name}. ${fold(dish.description ?? "").replace(NOT, " ")}`
  const tastes = new Set<Taste>()
  const named = new Set<Taste>()
  for (const tag of dish.tags) if (tag !== "new") tastes.add(tag)
  for (const taste of ASKED[kind]) {
    // Fruit in a description is often only a garnish or a dressing.
    if (WORDS[taste].test(taste === "fruity" ? name : all)) tastes.add(taste)
    if (WORDS[taste].test(name)) named.add(taste)
  }
  if (kind === "drink") {
    const words = `${fold(category)}. ${all}`.replace(/ice cream/g, " ")
    // The dish's own name decides over its category ("Iced Tea" under "Tea").
    if (ICED.test(name) || (!/\bhot\b/.test(name) && ICED.test(words))) tastes.add("iced")
    else if (HOT.test(words)) tastes.add("hot")
  }
  return { kind, tastes, named, morning: /\b(breakfast|brunch)\b/.test(fold(category)) }
}
