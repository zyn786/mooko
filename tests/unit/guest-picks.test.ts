import { describe, expect, it } from "vitest"
import { alsoLike, budgetCaps, fitting, parseFavourites, priceCap, recommend } from "@/features/menu/guest-picks"

const item = (id: string, categoryId: string, price: number, more: Partial<Parameters<typeof fitting>[0][number]> = {}) => ({
  id,
  categoryId,
  priceMinor: price * 100,
  isAvailable: true,
  isFeatured: false,
  imageUrl: null,
  tags: [],
  ...more,
})
const menu = [
  item("latte", "coffee", 780),
  item("cappuccino", "coffee", 520, { isFeatured: true }),
  item("gone", "coffee", 300, { isAvailable: false, isFeatured: true }),
  item("panini", "savoury", 1420, { tags: ["spicy"] }),
  item("toast", "savoury", 1250, { tags: ["veg"], imageUrl: "x" }),
]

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

describe("help me choose", () => {
  it("never suggests a sold-out dish", () => {
    expect(fitting(menu, {}).map((i) => i.id)).not.toContain("gone")
  })
  it("combines category, preference and budget; the cap itself is excluded", () => {
    expect(fitting(menu, { categoryId: "savoury", tag: "veg" }).map((i) => i.id)).toEqual(["toast"])
    expect(fitting(menu, { cap: 78_000 }).map((i) => i.id)).toEqual(["cappuccino"])
  })
  it("puts featured dishes first and keeps the menu's order otherwise", () => {
    expect(recommend(menu, {}).map((i) => i.id)).toEqual(["cappuccino", "latte", "panini"])
  })
})

describe("alsoLike", () => {
  it("suggests other dishes in stock, other categories first", () => {
    expect(alsoLike(menu, menu[0]!).map((i) => i.id)).toEqual(["toast", "panini", "cappuccino"])
  })
})

describe("parseFavourites", () => {
  it("ignores anything that isn't a list of ids", () => {
    expect(parseFavourites('["a",1,"b"]')).toEqual(["a", "b"])
    expect(parseFavourites("{}")).toEqual([])
    expect(parseFavourites("not json")).toEqual([])
  })
})
