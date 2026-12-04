import { describe, expect, it } from "vitest"
import { feedbackFilterSchema, submitFeedbackSchema } from "@/features/feedback/schemas"

const base = {
  restaurantId: "6f1c1a0e-1b2c-4d3e-8f90-123456789abc",
  message: "",
  contactName: "",
  contactEmail: "",
  contactPhone: "",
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
