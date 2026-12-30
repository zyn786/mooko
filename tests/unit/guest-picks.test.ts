import { describe, expect, it } from "vitest"
import type { Kind, Taste } from "@/features/menu/dish-facts"
import {
  alsoLike,
  budgetCaps,
  capsToAsk,
  comboPairs,
  countFor,
  fitting,
  nextQuestion,
  parseFavourites,
  priceCap,
  rankPicks,
  round,
  surprise,
  tastesToAsk,
  variedPairs,
  type Dish,
} from "@/features/menu/guest-picks"

const item = (id: string, categoryId: string, kind: Kind, price: number, tastes: Taste[] = [], more: Partial<Dish> = {}): Dish => ({
  id,
  categoryId,
  priceMinor: price * 100,
  isAvailable: true,
  isFeatured: false,
  imageUrl: null,
  kind,
  tastes: new Set(tastes),
  named: new Set(),
  morning: false,
  ...more,
})
const menu = [
  item("latte", "coffee", "drink", 780, ["hot"]),
  item("cappuccino", "coffee", "drink", 520, ["hot"], { isFeatured: true }),
  item("gone", "coffee", "drink", 300, [], { isAvailable: false, isFeatured: true }),
  item("cooler", "refreshers", "drink", 745, ["iced"]),
  item("caesar", "salads", "food", 1545, ["chicken"], { isFeatured: true }),
  item("wings", "plates", "food", 1445, ["chicken", "spicy"], { named: new Set<Taste>(["chicken"]) }),
  item("steak", "mains", "food", 3495, ["beef"], { imageUrl: "x" }),
  item("omelet", "breakfast", "food", 1495, [], { morning: true }),
  item("brownie", "dessert", "sweet", 1545, ["chocolate"]),
]
const ids = (list: Dish[]) => list.map((i) => i.id)

describe("price caps", () => {
  it("picks a round price that splits the menu", () => {
    expect(priceCap([520, 650, 780, 890, 950, 1250, 1420].map((p) => p * 100))).toBe(80_000)
  })
  it("offers none when every dish costs about the same", () => {
    expect(priceCap([650, 680, 700].map((p) => p * 100))).toBeNull()
    expect(priceCap([])).toBeNull()
    expect(budgetCaps([650, 680].map((p) => p * 100))).toEqual([])
  })
  it("gives at most two different budgets, low to high", () => {
    expect(budgetCaps([200, 400, 600, 900, 1200, 1800, 2500].map((p) => p * 100))).toEqual([50_000, 150_000])
  })
})

describe("what fits", () => {
  it("never suggests a sold-out dish", () => {
    expect(ids(fitting(menu, {}))).not.toContain("gone")
  })
  it("someone who wants food gets no drinks and no desserts", () => {
    expect(ids(fitting(menu, { kind: "food" }))).toEqual(["caesar", "wings", "steak", "omelet"])
  })
  it("combines category, taste and budget; the cap itself is excluded", () => {
    expect(ids(fitting(menu, { kind: "food", taste: "chicken", cap: 154_500 }))).toEqual(["wings"])
    expect(ids(fitting(menu, { categoryId: "coffee", cap: 78_000 }))).toEqual(["cappuccino"])
  })
})

describe("the best picks", () => {
  it("puts a dish named after the wish before one that only contains it", () => {
    expect(ids(rankPicks(menu, { kind: "food", taste: "chicken" }))).toEqual(["wings", "caesar"])
  })
  it("ranks favourites, then featured dishes, then ones with a photo", () => {
    expect(ids(rankPicks(menu, { kind: "food" }))).toEqual(["caesar", "steak", "wings", "omelet"])
    expect(ids(rankPicks(menu, { categoryId: "coffee" }, new Set(["latte"])))).toEqual(["latte", "cappuccino"])
  })
  it("a surprise is something to eat, something to drink and something sweet", () => {
    expect(rankPicks(menu, {}).slice(0, 3).map((i) => i.kind)).toEqual(["food", "drink", "sweet"])
  })
  it("stays a mix on every round, also when one kind runs out first", () => {
    const ranked = rankPicks(menu, {})
    for (let turn = 0; turn < 9; turn++) {
      expect(surprise(ranked, turn).map((i) => i.kind), String(turn)).toEqual(["food", "drink", "sweet"])
    }
    expect(surprise(ranked, 0)[0]).not.toBe(surprise(ranked, 1)[0])
    // No sweets on the menu: a second dish instead, never the same one twice.
    const two = ranked.filter((i) => i.kind !== "sweet")
    for (let turn = 0; turn < 9; turn++) {
      const picks = surprise(two, turn)
      expect(picks.map((i) => i.kind)).toEqual(["food", "drink", "food"])
      expect(new Set(picks).size).toBe(3)
    }
  })
  it("shows others on every round, always as many as it can", () => {
    const five = ["a", "b", "c", "d", "e"]
    expect(round(five, 0, 3)).toEqual(["a", "b", "c"])
    expect(round(five, 1, 3)).toEqual(["d", "e", "a"])
    expect(round(["a", "b"], 4, 3)).toEqual(["a", "b"])
    expect(round([], 2, 3)).toEqual([])
  })
})

describe("the questions", () => {
  it("asks for the mood first, unless there is one category", () => {
    expect(nextQuestion(menu, {})).toBe("mood")
    const plates = ["a", "b", "c", "d"].map((id, i) => item(id, "plates", "food", 500 + i * 400, i ? ["chicken"] : ["beef"]))
    expect(nextQuestion(plates, {})).toBe("taste")
  })
  it("stops asking once three dishes or fewer are left", () => {
    expect(nextQuestion(menu, { categoryId: "coffee" })).toBeNull()
    expect(nextQuestion(menu, { kind: "food" })).toBe("taste")
    expect(nextQuestion(menu, { kind: "food", taste: "chicken" })).toBeNull()
    expect(nextQuestion(menu, { kind: "food", taste: null })).toBe("cap")
    expect(nextQuestion(menu, { kind: "food", taste: null, cap: null })).toBeNull()
  })
  it("offers only answers that find something and narrow the choice", () => {
    expect(tastesToAsk(menu, { kind: "food" })).toEqual(["spicy", "chicken", "beef"])
    expect(tastesToAsk(menu, { kind: "drink" })).toEqual(["hot", "iced"])
    for (const cap of capsToAsk(menu, { kind: "food" })) {
      const n = countFor(menu, { kind: "food", cap })
      expect(n > 0 && n < 4, String(cap)).toBe(true)
    }
  })
})

describe("a drink with a bite", () => {
  it("is always one drink and one thing to eat, within the budget", () => {
    const pairs = comboPairs(menu, {})
    expect(pairs).toHaveLength(15)
    expect(pairs.every((p) => p.drink.kind === "drink" && p.bite.kind !== "drink")).toBe(true)
    expect(comboPairs(menu, { cap: 200_000 }).every((p) => p.totalMinor < 200_000)).toBe(true)
  })
  it("puts hot drinks with breakfast and sweets, iced ones with other food", () => {
    const top = comboPairs(menu, {}).slice(0, 7)
    for (const { drink, bite } of top) {
      expect(drink.tastes.has("hot"), `${drink.id} + ${bite.id}`).toBe(bite.kind === "sweet" || bite.morning)
    }
  })
  it("applies the taste to the bite", () => {
    expect(new Set(comboPairs(menu, { taste: "beef" }).map((p) => p.bite.id))).toEqual(new Set(["steak"]))
  })
  it("changes both from one pair to the next", () => {
    const pairs = variedPairs(comboPairs(menu, {}), 4)
    expect(pairs).toHaveLength(4)
    for (let i = 1; i < pairs.length; i++) {
      expect(pairs[i]!.drink.id).not.toBe(pairs[i - 1]!.drink.id)
      expect(pairs[i]!.bite.id).not.toBe(pairs[i - 1]!.bite.id)
    }
  })
})

describe("alsoLike", () => {
  const drinks = new Set(["coffee", "refreshers"])
  const by = (id: string) => menu.find((i) => i.id === id)!
  it("suggests food with a drink, and a drink with food", () => {
    expect(alsoLike(menu, by("latte"), drinks)[0]!.id).toBe("caesar")
    expect(alsoLike(menu, by("steak"), drinks)[0]!.id).toBe("cappuccino")
  })
  it("offers the same kind of dish instead of one that sold out", () => {
    expect(ids(alsoLike(menu, by("gone"), drinks)).slice(0, 2)).toEqual(["cappuccino", "latte"])
  })
})

describe("parseFavourites", () => {
  it("ignores anything that isn't a list of ids", () => {
    expect(parseFavourites('["a",1,"b"]')).toEqual(["a", "b"])
    expect(parseFavourites("{}")).toEqual([])
    expect(parseFavourites("not json")).toEqual([])
  })
})
