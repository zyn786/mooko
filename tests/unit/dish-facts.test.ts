import { describe, expect, it } from "vitest"
import { dishFacts, isExtra, kindOf } from "@/features/menu/dish-facts"

describe("what a category is", () => {
  it("reads it from the name", () => {
    for (const n of ["Espresso & Cold Brew", "Hot Coffee", "Tea", "Refreshers", "Chai", "Mocktails", "Ice Cream Shakes"]) {
      expect(kindOf(n, []), n).toBe("drink")
    }
    for (const n of ["Dessert", "Cakes & Desserts", "Coffee Cakes", "French Toast", "Pancake"]) expect(kindOf(n, []), n).toBe("sweet")
    for (const n of ["Mains", "Tea Time Snacks", "Sweet Corn Soup", "Karahi", "Sandwiches", "Breakfast", "Chimney"]) {
      expect(kindOf(n, []), n).toBe("food")
    }
  })
  it("reads it from the dishes when the name doesn't say, or says two things", () => {
    expect(kindOf("Praha Specials", ["Mint Lemonade", "Peach Iced Tea", "Ocean Blue"])).toBe("drink")
    expect(kindOf("Praha Specials", ["Beef Bowl", "Iced Tea", "Pasta"])).toBe("food")
    expect(kindOf("Cakes & Coffee", ["Red velvet cake", "Lotus cheesecake", "Latte"])).toBe("sweet")
  })
})

describe("what a dish is, from its own words", () => {
  const facts = (name: string, description = "", kind: "food" | "drink" | "sweet" = "food", category = "", tags: ("veg" | "spicy" | "new")[] = []) =>
    [...dishFacts({ name, description, tags }, category, kind).tastes].sort()
  it("finds the main ingredient in the name or description", () => {
    expect(facts("Praha's Caesar", "Mixed greens, grilled chicken, croutons")).toEqual(["chicken"])
    expect(facts("Praha's Prawn Linguine", "Olive oil based spicy, tangy clear sauce")).toEqual(["seafood", "spicy"])
    expect(facts("Praha BeefSmash", "Smashed beef patty burger.")).toEqual(["beef"])
  })
  it("is not fooled by what a dish doesn't have", () => {
    expect(facts("Garden wrap", "Without chicken. Not spicy, beef-free, plant-based chicken")).toEqual([])
  })
  it("calls a dish vegetarian only when the café says so", () => {
    expect(facts("Margherita", "Tomato sauce, mozzarella")).toEqual([])
    expect(facts("Margherita", "Tomato sauce, mozzarella", "food", "", ["veg"])).toEqual(["veg"])
  })
  it("knows hot from iced drinks", () => {
    expect(facts("Caffe Mocha", "Espresso with chocolate and steamed milk.", "drink", "Hot Coffee")).toEqual(["hot"])
    expect(facts("Peach Iced Tea", "", "drink", "Refreshers")).toEqual(["fruity", "iced"])
    expect(facts("Doodh Patti", "Strong milk tea", "drink", "Tea")).toEqual(["hot"])
    // "Hot sauce" on food says nothing about temperature.
    expect(facts("Tacos", "hot sauce")).toEqual(["spicy"])
  })
  it("knows which taste the name itself promises", () => {
    expect(dishFacts({ name: "Fried Chicken", description: "spicy", tags: [] }, "", "food").named).toEqual(new Set(["chicken"]))
  })
  it("leaves out water and add-ons", () => {
    expect(isExtra("Mineral Water - Large", "Refreshers")).toBe(true)
    expect(isExtra("Cheese slice", "Add-ons")).toBe(true)
    expect(isExtra("Watermelon Juice", "Refreshers")).toBe(false)
  })
})
