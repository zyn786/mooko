import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { FEEDBACK_HIGHLIGHTS, FEEDBACK_TOPICS } from "@/features/feedback/constants"
import { feedbackFilterSchema, submitFeedbackSchema } from "@/features/feedback/schemas"

const base = {
  restaurantId: "6f1c1a0e-1b2c-4d3e-8f90-123456789abc",
  message: "",
  contactName: "Ayesha",
  contactEmail: "",
  contactPhone: "0300 1234567",
}

describe("submitFeedbackSchema", () => {
  it("requires an overall rating 1–5 and treats 0 sub-ratings as not rated", () => {
    const ok = submitFeedbackSchema.parse({ ...base, overall: 4, food: 0, service: 5, atmosphere: 0 })
    expect(ok).toMatchObject({ overall: 4, food: null, service: 5, atmosphere: null, message: null })
    expect(submitFeedbackSchema.safeParse({ ...base, overall: 0, food: 0, service: 0, atmosphere: 0 }).success).toBe(false)
    expect(submitFeedbackSchema.safeParse({ ...base, overall: 6, food: 0, service: 0, atmosphere: 0 }).success).toBe(false)
  })

  it("normalises contact details", () => {
    const ok = submitFeedbackSchema.parse({
      ...base,
      overall: 3,
      food: 0,
      service: 0,
      atmosphere: 0,
      contactEmail: " Guest@Example.COM ",
      contactPhone: "0300 1234567",
    })
    expect(ok.contactEmail).toBe("guest@example.com")
    expect(ok.contactPhone).toBe("+923001234567")
  })

  it("treats missing optional keys as empty (the sheet sends no email)", () => {
    const ok = submitFeedbackSchema.parse({
      restaurantId: base.restaurantId,
      contactName: "Ayesha",
      contactPhone: "0300 1234567",
      overall: 5,
    })
    expect(ok).toMatchObject({ contactEmail: null, message: null, food: null, contactPhone: "+923001234567" })
  })

  it("takes feedback without contact details, but a name needs a number to reply to", () => {
    const r = { ...base, overall: 4 }
    expect(submitFeedbackSchema.parse({ ...r, contactName: "", contactPhone: "" })).toMatchObject({
      contactName: null,
      contactPhone: null,
    })
    expect(submitFeedbackSchema.safeParse({ ...r, contactName: "" }).success).toBe(true)
    const noPhone = submitFeedbackSchema.safeParse({ ...r, contactPhone: "" })
    expect(noPhone.error?.issues.map((i) => i.path[0])).toEqual(["contactPhone"])
    expect(submitFeedbackSchema.safeParse({ ...r, contactPhone: "12" }).success).toBe(false)
  })

  it("accepts known topics only and drops duplicates", () => {
    const r = { ...base, overall: 5 }
    expect(submitFeedbackSchema.parse(r).highlights).toEqual([])
    expect(submitFeedbackSchema.parse({ ...r, highlights: ["food", "long_wait", "food"] }).highlights).toEqual(["food", "long_wait"])
    expect(submitFeedbackSchema.safeParse({ ...r, highlights: ["parking"] }).success).toBe(false)
  })

  it("offers only topics the database accepts", () => {
    const sql = readFileSync("supabase/migrations/20261231120000_feedback_topics.sql", "utf8")
    const allowed = [...sql.slice(sql.indexOf("array[")).matchAll(/'([a-z_]+)'/g)].map((m) => m[1])
    expect(allowed.sort()).toEqual([...FEEDBACK_HIGHLIGHTS].sort())
    for (const side of Object.values(FEEDBACK_TOPICS)) {
      for (const [value] of side.topics) expect(FEEDBACK_HIGHLIGHTS).toContain(value)
    }
  })

  it("rejects a filled honeypot and over-long messages", () => {
    const r = { ...base, overall: 5, food: 0, service: 0, atmosphere: 0 }
    expect(submitFeedbackSchema.safeParse({ ...r, website: "http://spam" }).success).toBe(false)
    expect(submitFeedbackSchema.safeParse({ ...r, message: "x".repeat(2001) }).success).toBe(false)
  })
})

describe("feedbackFilterSchema", () => {
  it("falls back to safe defaults for junk query params", () => {
    expect(feedbackFilterSchema.parse({ status: "drop table", rating: "x", sort: 1, page: "-3" })).toEqual({
      status: "new",
      rating: "all",
      sort: "newest",
      page: 1,
      q: "",
    })
    expect(feedbackFilterSchema.parse({ status: "archived", page: "2" })).toMatchObject({ status: "archived", page: 2 })
  })

  it("trims search text and drops oversized input", () => {
    expect(feedbackFilterSchema.parse({ q: "  cold latte " }).q).toBe("cold latte")
    expect(feedbackFilterSchema.parse({ q: "x".repeat(81) }).q).toBe("")
  })
})

describe("escapeLike", () => {
  it("treats % _ and \\ literally", async () => {
    const { escapeLike } = await import("@/lib/like")
    expect(escapeLike("50% off_now\\")).toBe("50\\% off\\_now\\\\")
  })
})
