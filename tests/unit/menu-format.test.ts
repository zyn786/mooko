import { describe, expect, it } from "vitest"
import { itemMetaLine, itemPriceLabel, servingLabel } from "@/features/menu/format"

describe("servingLabel", () => {
  it("reads a bare number as Serves N", () => {
    expect(servingLabel("2")).toBe("Serves 2")
    expect(servingLabel(" 4 ")).toBe("Serves 4")
  })
  it("keeps other text as typed", () => {
    expect(servingLabel("250 ml")).toBe("250 ml")
    expect(servingLabel("Serves 2")).toBe("Serves 2")
  })
  it("is null when empty", () => {
    expect(servingLabel(null)).toBeNull()
    expect(servingLabel("  ")).toBeNull()
  })
})

describe("itemMetaLine", () => {
  it("joins only the parts that are set", () => {
    expect(itemMetaLine({ servingSize: "2", prepMinutes: 15, caloriesKcal: 1200 })).toBe("Serves 2 · 15 min · 1,200 kcal")
    expect(itemMetaLine({ servingSize: null, prepMinutes: null, caloriesKcal: 0 })).toBe("0 kcal")
    expect(itemMetaLine({ servingSize: null, prepMinutes: null, caloriesKcal: null })).toBeNull()
  })
})

describe("itemPriceLabel", () => {
  it("shows one price, never 'from' (sizes are hidden in the UI)", () => {
    expect(itemPriceLabel({ priceMinor: 75000, currency: "PKR" })).not.toMatch(/from/)
    expect(itemPriceLabel({ priceMinor: 75000, currency: "PKR" })).toMatch(/750/)
  })
})
