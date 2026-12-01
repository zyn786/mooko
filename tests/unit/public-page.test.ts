import { describe, expect, it } from "vitest"
import { normalizeSocial, parseSections } from "@/features/public-page/schemas"
import { cldSrcSet, cldUrl } from "@/lib/cloudinary-url"
import { normalizePhone } from "@/lib/phone"

describe("normalizeSocial", () => {
  it.each([
    ["instagram", "@cafe.one", "https://instagram.com/cafe.one"],
    ["instagram", "https://www.instagram.com/cafe.one/", "https://www.instagram.com/cafe.one/"],
    ["tiktok", "cafeone", "https://tiktok.com/@cafeone"],
    ["facebook", "https://m.facebook.com/cafeone", "https://m.facebook.com/cafeone"],
    ["whatsapp", "0300 1234567", "https://wa.me/923001234567"],
    ["whatsapp", "https://wa.me/923001234567", "https://wa.me/923001234567"],
  ] as const)("%s %j → %s", (platform, input, expected) => {
    expect(normalizeSocial(platform, input)).toBe(expected)
  })

  it.each([
    ["instagram", "https://evil.com/cafe"],
    ["instagram", "http://instagram.com/cafe"],
    ["instagram", "javascript:alert(1)"],
    ["facebook", "https://notfacebook.com/x"],
    ["whatsapp", "https://evil.com/wa"],
    ["whatsapp", "abc"],
    ["tiktok", "has spaces"],
  ] as const)("rejects %s %j", (platform, input) => {
    expect(normalizeSocial(platform, input)).toBeNull()
  })
})

describe("normalizePhone", () => {
  it.each([
    ["0300 1234567", "+923001234567"],
    ["+92 300 1234567", "+923001234567"],
    ["0092-300-1234567", "+923001234567"],
    ["923001234567", "+923001234567"],
    ["+44 20 7946 0958", "+442079460958"],
  ])("%j → %s", (input, expected) => expect(normalizePhone(input)).toBe(expected))
  it.each(["", "abc", "123", "+0123456789"])("rejects %j", (input) => expect(normalizePhone(input)).toBeNull())
})

describe("parseSections", () => {
  it("defaults missing keys to visible and honours explicit false", () => {
    expect(parseSections({ wifi: false })).toMatchObject({ wifi: false, hours: true, reviews: true })
    expect(parseSections(null)).toMatchObject({ wifi: true })
  })
})

describe("cldUrl", () => {
  const src = "https://res.cloudinary.com/demo/image/upload/v17/mooko/restaurants/r1/cover/a.jpg"
  it("inserts delivery transformations", () => {
    expect(cldUrl(src, { width: 800, height: 400 })).toBe(
      "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_fill,w_800,h_400,g_auto/v17/mooko/restaurants/r1/cover/a.jpg",
    )
  })
  it("leaves other hosts alone", () => {
    expect(cldUrl("https://example.com/a.jpg", { width: 100 })).toBe("https://example.com/a.jpg")
  })
  it("builds a srcset", () => {
    expect(cldSrcSet(src, [480, 800], 0.5)).toContain("w_480,h_240")
  })
})

describe("social platforms", () => {
  it("no longer include X (Twitter)", async () => {
    const { SOCIAL_PLATFORMS } = await import("@/features/public-page/schemas")
    expect(SOCIAL_PLATFORMS).not.toContain("x" as never)
  })
})
