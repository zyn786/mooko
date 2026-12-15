import { describe, expect, it } from "vitest"
import { feedbackCsv, phoneForCsv } from "@/features/feedback/csv"
import type { FeedbackExportRow } from "@/features/feedback/queries"
import { csvText, localDateTimeFormatter, toCsv } from "@/lib/csv"

const row = (patch: Partial<FeedbackExportRow> = {}): FeedbackExportRow => ({
  overall: 4,
  food: 5,
  service: null,
  atmosphere: 3,
  highlights: ["food", "vibe"],
  message: "Great biryani, slow service",
  contactName: "Ali",
  contactEmail: "ali@example.com",
  contactPhone: "+923001234567",
  hasPhoto: true,
  status: "reviewed",
  createdAt: "2026-12-12T09:05:00Z",
  reviewedAt: "2026-12-12T19:30:00Z",
  ...patch,
})

const lines = (csv: string) => csv.replace(/^﻿/, "").trimEnd().split("\r\n")

describe("csvText (formula injection)", () => {
  it.each(["=1+1", "+92", "-2", "@SUM(A1)", "\t=1", "\r=1"])("neutralises %j", (v) => {
    expect(csvText(v)).toBe(`'${v}`)
  })

  it("leaves normal text and empty values alone", () => {
    expect(csvText("Loved it - again")).toBe("Loved it - again")
    expect(csvText(null)).toBe("")
    expect(csvText("")).toBe("")
  })
})

describe("toCsv", () => {
  it("adds a BOM, CRLF, and quotes commas, quotes and line breaks", () => {
    const csv = toCsv([["a,b", 'say "hi"', "two\nlines", null, 3]])
    expect(csv.startsWith("﻿")).toBe(true)
    expect(csv).toBe('﻿"a,b","say ""hi""","two\nlines",,3\r\n')
  })
})

describe("localDateTimeFormatter", () => {
  it("formats in the restaurant's time zone, 24-hour", () => {
    expect(localDateTimeFormatter("Asia/Karachi")("2026-12-12T19:30:00Z")).toBe("2026-12-13 00:30")
    expect(localDateTimeFormatter("UTC")("2026-12-12T00:05:00Z")).toBe("2026-12-12 00:05")
  })
})

describe("phoneForCsv", () => {
  it("writes Pakistani numbers in the local form", () => {
    expect(phoneForCsv("+923001234567")).toBe("0300 1234567")
  })
  it("keeps other numbers as text", () => {
    expect(phoneForCsv("+447700900123")).toBe("'+447700900123")
    expect(phoneForCsv(null)).toBe("")
  })
})

describe("feedbackCsv", () => {
  it("has a header and one row per message, times in the restaurant's zone", () => {
    const out = lines(feedbackCsv([row()], "Asia/Karachi"))
    expect(out).toHaveLength(2)
    expect(out[0]).toBe(
      "Received,Status,Overall,Food,Service,Atmosphere,What stood out,Comment,Name,Phone,Email,Photo,Reviewed",
    )
    expect(out[1]).toBe(
      '2026-12-12 14:05,Reviewed,4,5,,3,Food; Vibe,"Great biryani, slow service",Ali,0300 1234567,ali@example.com,Yes,2026-12-13 00:30',
    )
  })

  it("keeps guest text that looks like a formula as text", () => {
    const out = lines(
      feedbackCsv([row({ message: '=HYPERLINK("http://x","click")', contactName: "@admin", hasPhoto: false })], "UTC"),
    )
    expect(out[1]).toContain(`"'=HYPERLINK(""http://x"",""click"")",'@admin`)
    expect(out[1]).toMatch(/,,2026-12-12 19:30$/)
  })

  it("is just the header when nothing matches", () => {
    expect(lines(feedbackCsv([], "UTC"))).toHaveLength(1)
  })
})
