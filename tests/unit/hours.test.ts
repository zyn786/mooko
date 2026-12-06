import { describe, expect, it } from "vitest"
import { formatDay, formatTime, localClock, openState, parseOpeningHours, type OpeningHours } from "@/features/public-page/hours"
import { formatShortTime, statusLine } from "@/features/public-page/hours-core"

const TZ = "Asia/Karachi" // UTC+5, no DST
// 2026-12-07 is a Monday. Karachi local = UTC + 5h.
const at = (iso: string) => new Date(iso)

describe("localClock", () => {
  it("converts to the restaurant time zone", () => {
    expect(localClock(at("2026-12-07T04:30:00Z"), TZ)).toEqual({ day: "mon", minutes: 9 * 60 + 30 })
    // 21:00 UTC Monday = 02:00 Tuesday in Karachi
    expect(localClock(at("2026-12-07T21:00:00Z"), TZ)).toEqual({ day: "tue", minutes: 120 })
  })
})

describe("openState", () => {
  const hours: OpeningHours = {
    mon: [["09:00", "23:00"]],
    tue: [["18:00", "02:00"]], // past midnight
    wed: [],
  }

  it("is open inside an interval", () => {
    expect(openState(hours, TZ, at("2026-12-07T05:00:00Z"))).toEqual({ known: true, open: true }) // Mon 10:00
  })
  it("is closed before opening", () => {
    expect(openState(hours, TZ, at("2026-12-07T03:00:00Z"))).toEqual({ known: true, open: false }) // Mon 08:00
  })
  it("closing time is exclusive", () => {
    expect(openState(hours, TZ, at("2026-12-07T18:00:00Z"))).toEqual({ known: true, open: false }) // Mon 23:00
  })
  it("handles hours past midnight on the next day", () => {
    // Wed 01:00 Karachi = Tue 20:00 UTC; Tuesday's 18:00–02:00 spills over.
    expect(openState(hours, TZ, at("2026-12-08T20:00:00Z"))).toEqual({ known: true, open: true })
    // Wed 03:00 → closed
    expect(openState(hours, TZ, at("2026-12-08T22:00:00Z"))).toEqual({ known: true, open: false })
  })
  it("returns unknown when no hours are set for today or yesterday", () => {
    expect(openState({}, TZ, at("2026-12-07T05:00:00Z"))).toEqual({ known: false })
  })
})

describe("statusLine", () => {
  const hours: OpeningHours = {
    mon: [["09:00", "23:00"]],
    tue: [["18:00", "02:00"]],
    wed: [],
  }
  const text = (iso: string) => {
    const s = statusLine(hours, TZ, at(iso))
    return s.known ? s.text : null
  }

  it("says until when it is open", () => {
    expect(text("2026-12-07T05:00:00Z")).toBe("Open until 11 PM") // Mon 10:00
    expect(text("2026-12-08T20:00:00Z")).toBe("Open until 2 AM") // Wed 01:00, Tuesday spills over
  })
  it("says when it opens next", () => {
    expect(text("2026-12-07T03:00:00Z")).toBe("Closed · Opens 9 AM") // Mon 08:00
    expect(text("2026-12-07T18:00:00Z")).toBe("Closed · Opens tomorrow 6 PM") // Mon 23:00
    expect(text("2026-12-08T22:00:00Z")).toBe("Closed · Opens Monday 9 AM") // Wed 03:00
  })
  it("keeps minutes when they matter", () => {
    expect(formatShortTime("21:30")).toBe("9:30 PM")
    expect(formatShortTime("09:00")).toBe("9 AM")
  })
  it("is unknown without hours", () => {
    expect(statusLine({}, TZ, at("2026-12-07T05:00:00Z"))).toEqual({ known: false })
  })
})

describe("parseOpeningHours", () => {
  it("accepts valid schedules", () => {
    expect(parseOpeningHours({ mon: [["08:00", "17:30"]], sun: [] })).toEqual({ mon: [["08:00", "17:30"]], sun: [] })
  })
  it.each([{ mon: [["8:00", "17:00"]] }, { mon: [["24:00", "17:00"]] }, { mon: [["10:00", "10:00"]] }, { funday: [] }, "nope"])(
    "falls back to empty for invalid %j",
    (value) => {
      expect(parseOpeningHours(value)).toEqual({})
    },
  )
})

describe("formatting", () => {
  it("formats times and days", () => {
    expect(formatTime("00:05")).toBe("12:05 AM")
    expect(formatTime("12:00")).toBe("12:00 PM")
    expect(formatTime("23:30")).toBe("11:30 PM")
    expect(formatDay([])).toBe("Closed")
    expect(formatDay(undefined)).toBe("—")
    expect(formatDay([["09:00", "17:00"]])).toBe("9:00 AM – 5:00 PM")
  })
})
