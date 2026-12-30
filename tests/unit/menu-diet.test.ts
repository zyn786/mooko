import { describe, expect, it } from "vitest"
import { dietaryOptions, matchesMenuFilter, searchWords } from "@/features/menu/diet"

describe("dietaryOptions", () => {
  it("offers only the dietary tags some item carries, in a fixed order", () => {
    expect(dietaryOptions([{ tags: ["new"] }, { tags: [] }])).toEqual([])
    expect(dietaryOptions([{ tags: ["spicy"] }, { tags: ["veg", "new"] }])).toEqual(["veg", "spicy"])
  })
})

describe("matchesMenuFilter", () => {
  const paneer = { tags: ["veg", "spicy"] as const }
  const chicken = { tags: ["spicy"] as const }
  it("needs both the search text and every chip", () => {
    expect(matchesMenuFilter(paneer, "paneer tikka", [], [])).toBe(true)
    expect(matchesMenuFilter(chicken, "chicken tikka", ["tikka"], ["veg"])).toBe(false)
    expect(matchesMenuFilter(paneer, "paneer tikka", ["tikka"], ["veg", "spicy"])).toBe(true)
    expect(matchesMenuFilter(paneer, "paneer tikka", ["karahi"], ["veg"])).toBe(false)
    expect(matchesMenuFilter(chicken, "chicken tikka", [], ["veg", "spicy"])).toBe(false)
  })

  it("finds words in any order, and plurals", () => {
    expect(searchWords(" latte  iced ")).toEqual(["latte", "iced"])
    expect(matchesMenuFilter(chicken, "iced spanish latte", searchWords("latte iced"), [])).toBe(true)
    expect(matchesMenuFilter(chicken, "butter croissant", searchWords("croissants"), [])).toBe(true)
    expect(searchWords("bbs")).toEqual(["bbs"])
    expect(searchWords("کشمیری")).toEqual(["کشمیری"])
  })
})
