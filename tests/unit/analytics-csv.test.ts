import { describe, expect, it } from "vitest"
import { analyticsCsv } from "@/features/analytics/csv"
import type { DayRow } from "@/features/analytics/queries"

const day = (d: string, n: number): DayRow => ({
  day: d,
  visitors: n,
  scans: n,
  feedback: n,
  profile_view: n,
  menu_view: n,
  wifi_reveal: n,
  review_click: n,
  directions_click: n,
  contact_click: n,
  social_click: n,
})

describe("analyticsCsv", () => {
  const csv = analyticsCsv([day("2026-12-01", 1), day("2026-12-02", 2)])
  const lines = csv.replace(/^﻿/, "").trimEnd().split("\r\n")

  it("starts with a BOM and uses CRLF", () => {
    expect(csv.startsWith("﻿")).toBe(true)
    expect(csv).toContain("\r\n")
  })

  it("has a header, one row per day and a totals row", () => {
    expect(lines).toHaveLength(4)
    expect(lines[0]).toBe(
      "Date,Visitors,QR & NFC scans,Page views,Menu views,Wi-Fi shown,Google review taps,Directions taps,Contact taps,Social taps,Feedback received",
    )
    expect(lines[1]).toBe("2026-12-01,1,1,1,1,1,1,1,1,1,1")
    expect(lines[3]).toBe("Total,3,3,3,3,3,3,3,3,3,3")
  })

  it("still has a header and totals for an empty range", () => {
    const empty = analyticsCsv([]).replace(/^﻿/, "").trimEnd().split("\r\n")
    expect(empty).toHaveLength(2)
    expect(empty[1]).toBe("Total,0,0,0,0,0,0,0,0,0,0")
  })
})
