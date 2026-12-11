import { describe, expect, it } from "vitest"
import { aggregatePlatform, type RestaurantDaily } from "@/features/super-admin/platform-analytics-core"

const restaurants = [
  { id: "a", name: "Alpha", slug: "alpha", city: "Lahore", category: "Cafe" },
  { id: "b", name: "Bravo", slug: "bravo", city: " lahore", category: null },
  { id: "c", name: "Charlie", slug: "charlie", city: null, category: "Cafe" },
]

const daily = new Map<string, RestaurantDaily>([
  [
    "a",
    {
      engagement: [
        { day: "2026-12-10", type: null, events: 0, visitors: "5" },
        { day: "2026-12-10", type: "scan", events: "3", visitors: 0 },
        { day: "2026-12-11", type: "profile_view", events: 7, visitors: 0 },
        { day: "2026-12-11", type: "menu_view", events: 4, visitors: 0 },
        // Previous period
        { day: "2026-12-08", type: null, events: 0, visitors: 2 },
        { day: "2026-12-09", type: "scan", events: 1, visitors: 0 },
        // Before the previous period: ignored
        { day: "2026-12-01", type: null, events: 0, visitors: 99 },
      ],
      feedback: [
        { day: "2026-12-10", rating: 5, responses: 2 },
        { day: "2026-12-11", rating: 2, responses: "1" },
        { day: "2026-12-09", rating: 4, responses: 1 },
      ],
    },
  ],
  ["b", { engagement: [{ day: "2026-12-12", type: null, events: 0, visitors: 8 }], feedback: [] }],
])

const result = aggregatePlatform({ restaurants, daily, from: "2026-12-10", to: "2026-12-12", prevFrom: "2026-12-07" })

describe("aggregatePlatform", () => {
  it("adds up the current period across restaurants", () => {
    expect(result.totals).toEqual({ visitors: 13, scans: 3, pageViews: 7, menuViews: 4, feedback: 3, ratingAverage: 4 })
  })

  it("splits off the previous period and ignores older days", () => {
    expect(result.previous).toEqual({ visitors: 2, scans: 1, pageViews: 0, menuViews: 0, feedback: 1, ratingAverage: 4 })
  })

  it("has one series row per day, zeros included", () => {
    expect(result.series.map((d) => [d.day, d.visitors, d.feedback])).toEqual([
      ["2026-12-10", 5, 2],
      ["2026-12-11", 0, 1],
      ["2026-12-12", 8, 0],
    ])
  })

  it("ranks restaurants by visitors and counts the active ones", () => {
    expect(result.restaurants.map((r) => [r.id, r.visitors, r.ratingAverage])).toEqual([
      ["b", 8, null],
      ["a", 5, 4],
      ["c", 0, null],
    ])
    expect(result.activeRestaurants).toBe(2)
  })

  it("groups cities case- and space-insensitively, with a bucket for blanks", () => {
    expect(result.byCity).toEqual([
      { label: "Lahore", restaurants: 2, visitors: 13, scans: 3 },
      { label: "No city", restaurants: 1, visitors: 0, scans: 0 },
    ])
    expect(result.byCategory.map((c) => [c.label, c.restaurants])).toEqual([
      ["No category", 1],
      ["Cafe", 2],
    ])
  })
})
