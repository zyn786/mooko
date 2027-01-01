import { describe, expect, it } from "vitest"
import { openingHoursSchema } from "@/features/public-page/hours"
import { isValidSlug } from "@/features/restaurants/slug"
import {
  blankMenu,
  hoursToPlan,
  maxTables,
  planToHours,
  sampleMenu,
  setupItems,
  slugCandidates,
  stepFrom,
  tableNumber,
  tidyDraft,
  type SetupFacts,
} from "@/features/onboarding/setup"

describe("setup steps", () => {
  it("opens the step in the address", () => {
    expect(stepFrom("menu", true)).toBe("menu")
    expect(stepFrom("nope", true)).toBe("welcome")
    expect(stepFrom(null, false)).toBe("welcome")
  })

  it("asks for the café first when there isn't one", () => {
    expect(stepFrom("scan", false)).toBe("place")
  })
})

describe("web address from the café name", () => {
  it("tries the name, then the city, then a random ending", () => {
    expect(slugCandidates("Chai Corner", "Lahore", "x7k2")).toEqual(["chai-corner", "chai-corner-lahore", "chai-corner-x7k2"])
  })

  it("never offers an address that isn't allowed", () => {
    for (const name of ["چائے خانہ", "B", "Dashboard", "x".repeat(80)]) {
      const all = slugCandidates(name, "Lahore", "x7k2")
      expect(all.length).toBeGreaterThan(0)
      expect(all.every(isValidSlug), all.join()).toBe(true)
    }
  })
})

describe("opening hours presets", () => {
  it("turns a preset and days off into weekly hours the server accepts", () => {
    const hours = planToHours({ open: "09:00", close: "00:00", closed: ["fri"] })
    expect(hours.mon).toEqual([["09:00", "00:00"]])
    expect(hours.fri).toEqual([])
    expect(openingHoursSchema.safeParse(hours).success).toBe(true)
    expect(openingHoursSchema.safeParse(planToHours({ open: "00:00", close: "23:59", closed: [] })).success).toBe(true)
  })

  it("reads saved hours back, and leaves different hours per day alone", () => {
    const plan = { open: "08:00", close: "23:00", closed: ["sun" as const] }
    expect(hoursToPlan(planToHours(plan))).toEqual(plan)
    expect(hoursToPlan({})).toBeNull()
    expect(hoursToPlan({ ...planToHours(plan), sat: [["10:00", "23:00"]] })).toBe("mixed")
    expect(hoursToPlan({ ...planToHours(plan), sat: [["08:00", "12:00"], ["14:00", "23:00"]] })).toBe("mixed")
    // Every day closed, or only some days filled in: not one of our plans either.
    expect(hoursToPlan({ mon: [["08:00", "23:00"]] })).toBe("mixed")
  })
})

describe("table codes", () => {
  it("finds the table number in a label", () => {
    expect(tableNumber("Table 4")).toBe(4)
    expect(tableNumber("table 04")).toBe(4)
    expect(tableNumber("Counter")).toBeNull()
    expect(tableNumber("Table 4 window")).toBeNull()
    expect(tableNumber("Table 0")).toBeNull()
  })

  it("stops at what the plan still has room for", () => {
    // 15 codes, one used by Table 1: 14 more.
    expect(maxTables({ used: 1, limit: 15 }, [1])).toBe(15)
    // Counter and entrance codes take room too.
    expect(maxTables({ used: 3, limit: 15 }, [1])).toBe(13)
    // Tables that already have a code cost nothing.
    expect(maxTables({ used: 15, limit: 15 }, [1, 2, 3])).toBe(3)
    expect(maxTables({ used: 5, limit: 5 }, [])).toBe(0)
    expect(maxTables({ used: 1, limit: null }, [1])).toBe(50)
  })
})

describe("typed and sample menus", () => {
  it("starts with three empty dishes, and drops the ones left empty", () => {
    const menu = blankMenu()
    expect(menu.categories[0]!.items).toHaveLength(3)
    expect(tidyDraft(menu).categories).toEqual([])
    menu.categories[0]!.items[1]!.name = "Karak Chai"
    expect(tidyDraft(menu).categories[0]!.items.map((i) => i.name)).toEqual(["Karak Chai"])
  })

  it("gives every sample dish a price", () => {
    const items = sampleMenu().categories.flatMap((c) => c.items)
    expect(items.map((i) => [i.name, i.price])).toContainEqual(["Cappuccino", "650"])
    expect(items.every((i) => Number(i.price) > 0 && i.include)).toBe(true)
  })
})

describe("setup checklist", () => {
  const facts: SetupFacts = {
    city: "Lahore",
    hasLogo: true,
    dishes: 5,
    hasWifi: true,
    hasHours: true,
    qrCodes: 10,
    scans: 3,
    published: true,
    hasReviewLink: true,
    team: 2,
    canInvite: true,
    loyalty: true,
  }
  const open = (f: Partial<SetupFacts>) => setupItems({ ...facts, ...f }).filter((i) => !i.done).map((i) => i.key)

  it("is finished only when everything is really there", () => {
    expect(open({})).toEqual([])
    expect(open({ dishes: 0, scans: 0, qrCodes: 1 })).toEqual(["menu", "scan", "print"])
  })

  it("says what is missing", () => {
    const hint = (f: Partial<SetupFacts>, key: string) => setupItems({ ...facts, ...f }).find((i) => i.key === key)!.hint
    expect(hint({ hasLogo: false }, "place")).toBe("Add your logo")
    expect(hint({ hasWifi: false }, "wifi")).toBe("Add your Wi-Fi")
    expect(hint({ hasHours: false }, "wifi")).toBe("Add your hours")
  })

  it("counts one card in use as printed", () => {
    expect(open({ qrCodes: 1, scans: 2 })).toEqual(["print"])
    expect(open({ qrCodes: 1, scans: 8 })).toEqual([])
  })

  it("leaves out what this person or plan doesn't have", () => {
    expect(setupItems({ ...facts, loyalty: null }).some((i) => i.key === "loyalty")).toBe(false)
    expect(setupItems({ ...facts, canInvite: false }).some((i) => i.key === "team")).toBe(false)
    expect(setupItems(facts).some((i) => i.key === "publish")).toBe(false)
    expect(open({ published: false })).toEqual(["publish"])
  })
})
