import { describe, expect, it } from "vitest"
import { initials } from "@/lib/initials"

describe("initials", () => {
  it.each([
    ["CAFE BAKLAVA", "CB"],
    ["Kolachi", "K"],
    ["  ayesha   khan ", "AK"],
    ["Muhammad Zain Ali", "MZ"],
    ["Tea & Toast", "TT"],
    ["7 Spices", "7S"],
    ["élan café", "ÉC"],
  ])("%s → %s", (name, letters) => expect(initials(name)).toBe(letters))

  it("falls back to the email, then to a question mark", () => {
    expect(initials(null, "zara.khan@example.test")).toBe("ZK")
    expect(initials("  ", "owner@example.test")).toBe("O")
    expect(initials("Sana", "zara.khan@example.test")).toBe("S")
    expect(initials(null, null)).toBe("?")
    expect(initials("&")).toBe("?")
  })
})
