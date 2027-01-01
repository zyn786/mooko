import { describe, expect, it } from "vitest"
import { menuForAi, readPicks, type AiDish } from "@/features/menu/ai-picks"

const dish = (id: string, name: string, major: number, more: Partial<AiDish> = {}): AiDish => ({
  id,
  name,
  description: null,
  priceMinor: major * 100,
  isAvailable: true,
  tags: [],
  category: "Food",
  ...more,
})
const dishes = [dish("a", "Chicken Karahi", 1450), dish("b", "Mango Lassi", 350), dish("c", "Fries", 300)]

describe("menuForAi", () => {
  it("numbers the dishes and gives their facts, one line each", () => {
    const text = menuForAi([dish("a", "Chicken\nKarahi", 1450, { description: "Ginger,  tomato", tags: ["spicy"] })])
    expect(text).toBe("1 | Food | Chicken Karahi | 1450 | spicy | Ginger, tomato")
  })
})

describe("readPicks", () => {
  it("maps numbers back to dishes and keeps the reason", () => {
    expect(readPicks({ picks: [{ n: 2, why: " Cold  and fruity " }] }, dishes)).toEqual([{ id: "b", why: "Cold and fruity" }])
  })

  it("drops unknown numbers and repeats, and stops at six", () => {
    const many = Array.from({ length: 9 }, (_, i) => dish(`d${i}`, `Dish ${i}`, 100))
    const picks = [{ n: 99 }, { n: 0 }, { n: "x" }, null, { n: 1, why: "one" }, { n: 1, why: "again" }]
    expect(readPicks({ picks }, dishes)).toEqual([{ id: "a", why: "one" }])
    expect(readPicks({ picks: many.map((_, i) => ({ n: i + 1, why: "" })) }, many)).toHaveLength(6)
  })

  it("holds the guest's budget even if the AI doesn't", () => {
    const raw = { max_price: 400, picks: [{ n: 1, why: "Hearty" }, { n: 2, why: "Cold" }] }
    expect(readPicks(raw, dishes).map((p) => p.id)).toEqual(["b"])
  })

  it("cuts long reasons and reads nonsense as no picks", () => {
    expect(readPicks({ picks: [{ n: 1, why: "x".repeat(500) }] }, dishes)[0]!.why.length).toBeLessThanOrEqual(90)
    for (const raw of [null, "hi", {}, { picks: "no" }]) expect(readPicks(raw, dishes)).toEqual([])
  })
})
