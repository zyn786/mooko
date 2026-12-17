import { describe, expect, it } from "vitest"
import { dietaryOptions, matchesMenuFilter } from "@/features/menu/diet"

describe("dietaryOptions", () => {
  it("offers only the dietary tags some item carries, in a fixed order", () => {
    expect(dietaryOptions([{ tags: ["new"] }, { tags: [] }])).toEqual([])
    expect(dietaryOptions([{ tags: ["spicy"] }, { tags: ["veg", "new"] }])).toEqual(["veg", "spicy"])
  })
})

describe("matchesMenuFilter", () => {
  const paneer = { tags: ["veg", "spicy"] as const }
  const chicken = { tags: ["spicy"] as const }
  it("needs both the search text and the chip", () => {
    expect(matchesMenuFilter(paneer, "paneer tikka", "", null)).toBe(true)
    expect(matchesMenuFilter(chicken, "chicken tikka", "tikka", "veg")).toBe(false)
    expect(matchesMenuFilter(paneer, "paneer tikka", "tikka", "veg")).toBe(true)
    expect(matchesMenuFilter(paneer, "paneer tikka", "karahi", "veg")).toBe(false)
    expect(matchesMenuFilter(chicken, "chicken tikka", "", "spicy")).toBe(true)
  })
})
