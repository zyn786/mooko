import { describe, expect, it } from "vitest"
import { isReviewLink, optionalReviewUrl } from "@/lib/validation"

describe("isReviewLink", () => {
  it.each([
    "https://g.page/r/CabcDEF123/review",
    "https://search.google.com/local/writereview?placeid=ChIJ123",
    "https://maps.app.goo.gl/YWCrzQjNkmssAaTJA",
  ])("accepts a link to a review page: %s", (url) => {
    expect(isReviewLink(url)).toBe(true)
  })

  it.each(["https://g.google.com", "https://g.google.com/", "https://google.com/?", "http://g.page/r/abc/review", "not a url"])(
    "refuses a bare site, http or junk: %s",
    (url) => {
      expect(isReviewLink(url)).toBe(false)
    },
  )
})

describe("optionalReviewUrl", () => {
  const schema = optionalReviewUrl()
  it("keeps empty as no link and explains a bare site", () => {
    expect(schema.parse("  ")).toBeNull()
    expect(schema.parse("https://g.page/r/abc/review")).toBe("https://g.page/r/abc/review")
    const bad = schema.safeParse("https://g.google.com")
    expect(bad.success).toBe(false)
    expect(bad.error?.issues[0]?.message).toMatch(/review page/)
  })
})
