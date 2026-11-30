import { describe, expect, it } from "vitest"
import { formatMoney, minorToMajorInput, parseMajorToMinor } from "@/lib/money"

describe("parseMajorToMinor", () => {
  it.each([
    ["1250", 125000],
    ["1,250", 125000],
    ["1250.5", 125050],
    ["1250.05", 125005],
    ["Rs 1,250.00", 125000],
    ["PKR 99", 9900],
    ["0", 0],
    ["0.01", 1],
    // floating point trap: 0.1 + 0.2 style values stay exact
    ["19.99", 1999],
    ["1.005", null],
  ])("%j → %j", (input, expected) => {
    expect(parseMajorToMinor(input)).toBe(expected)
  })

  it.each(["", "abc", "-5", "1.2.3", "12,34a", "1e5", "Infinity"])("rejects %j", (input) => {
    expect(parseMajorToMinor(input)).toBeNull()
  })
})

describe("minorToMajorInput", () => {
  it.each([
    [125000, "1250"],
    [125050, "1250.50"],
    [125005, "1250.05"],
    [0, "0"],
  ])("%j → %j", (minor, expected) => expect(minorToMajorInput(minor)).toBe(expected))

  it("round-trips with parse", () => {
    for (const minor of [0, 1, 99, 100, 1999, 125050, 99999999]) {
      expect(parseMajorToMinor(minorToMajorInput(minor))).toBe(minor)
    }
  })
})

describe("formatMoney", () => {
  it("formats PKR without trailing zeros for whole amounts", () => {
    expect(formatMoney(125000, "PKR")).toMatch(/1,250$/)
    expect(formatMoney(125000, "PKR")).not.toContain(".00")
    expect(formatMoney(125050, "PKR")).toMatch(/1,250\.50$/)
  })
})
