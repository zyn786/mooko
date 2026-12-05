import { describe, expect, it } from "vitest"
import { itemSchema } from "@/features/menu/schemas"

const base = {
  restaurantId: "00000000-0000-4000-8000-000000000001",
  requestId: "00000000-0000-4000-8000-000000000002",
  categoryId: "00000000-0000-4000-8000-000000000003",
  name: "Chicken Karahi",
  description: "",
  imageUrl: "",
  isAvailable: true,
  isVisible: true,
}

function errorsOf(input: object) {
  const r = itemSchema.safeParse({ ...base, ...input })
  return r.success ? {} : Object.fromEntries(r.error.issues.map((i) => [i.path.join("."), i.message]))
}

describe("menu item schema: price, sizes and details", () => {
  it("single price → minor units, no sizes, empty details become null", () => {
    const r = itemSchema.parse({ ...base, price: "650.50" })
    expect(r.price).toBe(65050)
    expect(r.variants).toEqual([])
    expect(r.servingSize).toBeNull()
    expect(r.prepMinutes).toBeNull()
    expect(r.calories).toBeNull()
  })

  it("details are parsed and range-checked", () => {
    const r = itemSchema.parse({ ...base, price: "650", servingSize: " Serves 2 ", prepMinutes: "15", calories: "0" })
    expect(r).toMatchObject({ servingSize: "Serves 2", prepMinutes: 15, calories: 0 })
    expect(errorsOf({ price: "650", prepMinutes: "0" })).toHaveProperty("prepMinutes")
    expect(errorsOf({ price: "650", prepMinutes: "1.5" })).toHaveProperty("prepMinutes")
    expect(errorsOf({ price: "650", calories: "10001" })).toHaveProperty("calories")
    expect(errorsOf({ price: "650", servingSize: "x".repeat(41) })).toHaveProperty("servingSize")
  })

  it("sizes: price becomes the cheapest size, the single price is ignored", () => {
    const r = itemSchema.parse({
      ...base,
      price: "",
      variants: [
        { label: "Full", price: "2200" },
        { label: "Half", price: "1200" },
      ],
    })
    expect(r.price).toBe(120000)
    expect(r.variants).toEqual([
      { label: "Full", price_minor: 220000 },
      { label: "Half", price_minor: 120000 },
    ])
  })

  it("sizes: needs two or more, unique names, valid prices, at most six", () => {
    expect(errorsOf({ variants: [{ label: "Only", price: "100" }] })).toHaveProperty("variants")
    expect(
      errorsOf({
        variants: [
          { label: "Half", price: "1" },
          { label: "half", price: "2" },
        ],
      }),
    ).toHaveProperty("variants.1.label")
    expect(
      errorsOf({
        variants: [
          { label: "Half", price: "abc" },
          { label: "Full", price: "2" },
        ],
      }),
    ).toHaveProperty("variants.0.price")
    expect(errorsOf({ variants: Array.from({ length: 7 }, (_, i) => ({ label: `S${i}`, price: "1" })) })).toHaveProperty(
      "variants",
    )
  })

  it("no sizes and no price → price error", () => {
    expect(errorsOf({ price: "" })).toHaveProperty("price")
  })
})
