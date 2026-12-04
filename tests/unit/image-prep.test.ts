import { describe, expect, it } from "vitest"
import { checkDimensions, checkFile, fitWithin, IMAGE_RULES, MAX_SOURCE_BYTES } from "@/lib/image-prep"

describe("image preparation", () => {
  it("shrinks the longest side to the limit and keeps the aspect ratio", () => {
    expect(fitWithin(4032, 3024, 1600)).toEqual({ width: 1600, height: 1200 })
    expect(fitWithin(3024, 4032, 1600)).toEqual({ width: 1200, height: 1600 })
    expect(fitWithin(5000, 1000, 2400)).toEqual({ width: 2400, height: 480 })
  })

  it("never upscales small images", () => {
    expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 })
    expect(fitWithin(1600, 1600, 1600)).toEqual({ width: 1600, height: 1600 })
  })

  it("accepts big phone photos (they are shrunk) but refuses other types and huge files", () => {
    expect(checkFile({ type: "image/jpeg", size: 9 * 1024 * 1024 })).toBeNull()
    expect(checkFile({ type: "image/png", size: 1000 })).toBeNull()
    expect(checkFile({ type: "image/gif", size: 1000 })).toMatch(/JPG, PNG or WebP/)
    expect(checkFile({ type: "image/svg+xml", size: 1000 })).toMatch(/JPG, PNG or WebP/)
    expect(checkFile({ type: "application/pdf", size: 1000 })).toMatch(/JPG, PNG or WebP/)
    expect(checkFile({ type: "image/jpeg", size: MAX_SOURCE_BYTES + 1 })).toMatch(/too large/)
  })

  it("refuses photos too small to look sharp, per kind", () => {
    expect(checkDimensions(300, 900, "menu")).toMatch(/too small \(300×900\).*320/)
    expect(checkDimensions(320, 320, "menu")).toBeNull()
    expect(checkDimensions(1000, 500, "cover")).toMatch(/600/)
    expect(checkDimensions(128, 128, "logo")).toBeNull()
    expect(IMAGE_RULES.menu.maxSide).toBeLessThanOrEqual(1600)
  })
})
