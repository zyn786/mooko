import { describe, expect, it } from "vitest"
import {
  addDays,
  eachDay,
  percentChange,
  presetLabel,
  PRESETS,
  previousRange,
  RANGE_PRESETS,
  rangeNotice,
  resolveRange,
  todayIn,
} from "@/features/analytics/range"

const TZ = "Asia/Karachi"
// 2026-12-01T20:00Z is already 2 Dec in Karachi (UTC+5).
const NOW = new Date("2026-12-01T20:00:00Z")

describe("todayIn", () => {
  it("uses the restaurant's local date", () => {
    expect(todayIn(TZ, NOW)).toBe("2026-12-02")
    expect(todayIn("UTC", NOW)).toBe("2026-12-01")
  })
})

describe("resolveRange", () => {
  it("defaults to the last 30 days ending today (local)", () => {
    const r = resolveRange({}, TZ, NOW)
    expect(r).toMatchObject({ from: "2026-11-03", to: "2026-12-02", days: 30, preset: 30 })
  })

  it.each([
    [{ range: "7" }, 7],
    [{ range: "90" }, 90],
    [{ range: "5" }, 30],
    [{ range: "abc" }, 30],
  ])("preset %j → %d days", (params, days) => {
    expect(resolveRange(params, TZ, NOW).days).toBe(days)
  })

  it("accepts a valid custom range and clamps the end to today", () => {
    const r = resolveRange({ from: "2026-11-20", to: "2027-01-10" }, TZ, NOW)
    expect(r).toMatchObject({ from: "2026-11-20", to: "2026-12-02", preset: null })
  })

  it("caps custom ranges at 366 days", () => {
    const r = resolveRange({ from: "2020-01-01", to: "2026-12-02" }, TZ, NOW)
    expect(r.days).toBe(366)
    expect(r.to).toBe("2026-12-02")
  })

  it.each([
    [{ from: "2026-12-05", to: "2026-12-01" }],
    [{ from: "2026-02-30", to: "2026-03-01" }],
    [{ from: "not-a-date", to: "2026-12-01" }],
  ])("falls back to 30 days for invalid %j", (params) => {
    expect(resolveRange(params, TZ, NOW).preset).toBe(30)
  })
})

describe("date helpers", () => {
  it("adds days across month and year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01")
    expect(addDays("2024-03-01", -1)).toBe("2024-02-29")
  })
  it("lists each day inclusively", () => {
    expect(eachDay("2026-12-30", "2027-01-02")).toEqual(["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"])
  })
})

describe("previousRange", () => {
  it("is the same length, ending the day before", () => {
    const r = resolveRange({ range: "7" }, TZ, NOW)
    const prev = previousRange(r)
    expect(prev).toMatchObject({ from: "2026-11-19", to: "2026-11-25", days: 7, preset: null })
  })
  it("works across a month boundary for custom ranges", () => {
    const prev = previousRange(resolveRange({ from: "2026-11-01", to: "2026-11-15" }, TZ, NOW))
    expect(prev).toMatchObject({ from: "2026-10-17", to: "2026-10-31", days: 15 })
  })
})

describe("Today preset", () => {
  it("range=1 is today alone (local), labelled Today, compared with yesterday", () => {
    const r = resolveRange({ range: "1" }, TZ, NOW)
    expect(r).toMatchObject({ from: "2026-12-02", to: "2026-12-02", days: 1, preset: 1, label: "Today" })
    expect(previousRange(r)).toMatchObject({ from: "2026-12-01", to: "2026-12-01", days: 1, label: "yesterday" })
  })
  it("labels presets and single custom days plainly", () => {
    expect(RANGE_PRESETS.map(presetLabel)).toEqual(["Today", "7 days", "30 days", "90 days"])
    expect(PRESETS).toEqual([7, 30, 90])
    expect(resolveRange({ from: "2026-11-20", to: "2026-11-20" }, TZ, NOW).label).toBe("20 Nov")
    expect(previousRange(resolveRange({ from: "2026-11-20", to: "2026-11-20" }, TZ, NOW)).label).toBe("19 Nov")
  })
})

describe("percentChange", () => {
  it("rounds the change and hides it without a baseline", () => {
    expect(percentChange(15, 10)).toBe(50)
    expect(percentChange(5, 10)).toBe(-50)
    expect(percentChange(10, 10)).toBe(0)
    expect(percentChange(3, 0)).toBeNull()
  })
})

describe("rangeNotice", () => {
  const notice = (params: Record<string, string>) => rangeNotice(params, resolveRange(params, TZ, NOW))

  it("stays quiet for presets and for custom dates used as asked", () => {
    expect(notice({})).toBeNull()
    expect(notice({ range: "7" })).toBeNull()
    expect(notice({ from: "2026-11-01", to: "2026-11-10" })).toBeNull()
  })

  it("explains the fallback when From is after To", () => {
    expect(notice({ from: "2026-11-10", to: "2026-11-01" })).toMatch(/must be on or before.*last 30 days/)
  })

  it("explains a clamped range", () => {
    expect(notice({ from: "2026-11-01", to: "2026-12-31" })).toMatch(/can't go past today/)
    expect(notice({ from: "2024-01-01", to: "2026-12-01" })).toMatch(/366 days/)
  })
})
