import { describe, expect, it } from "vitest"
import { isProtectedPath, safeNextPath } from "@/lib/navigation"

describe("safeNextPath", () => {
  it.each([
    ["/dashboard", "/dashboard"],
    ["/dashboard/menu?tab=items#top", "/dashboard/menu?tab=items#top"],
    ["/b/cafe-one", "/b/cafe-one"],
  ])("keeps same-origin path %s", (input, expected) => {
    expect(safeNextPath(input)).toBe(expected)
  })

  it.each([
    "https://evil.com",
    "//evil.com",
    "/\\evil.com",
    "\\\\evil.com",
    "javascript:alert(1)",
    "dashboard",
    "",
    "   ",
    "/\u0000x",
    "/a\\b",
    null,
    undefined,
    42,
    `/${"a".repeat(600)}`,
  ])("rejects unsafe value %j", (input) => {
    expect(safeNextPath(input)).toBe("/dashboard")
  })

  it("uses the provided fallback", () => {
    expect(safeNextPath("//evil.com", "/")).toBe("/")
  })
})

describe("isProtectedPath", () => {
  it.each(["/dashboard", "/dashboard/menu", "/super-admin", "/super-admin/restaurants"])(
    "protects %s",
    (path) => expect(isProtectedPath(path)).toBe(true),
  )
  it.each(["/", "/login", "/b/cafe", "/dashboards", "/super-administrator"])(
    "does not protect %s",
    (path) => expect(isProtectedPath(path)).toBe(false),
  )
})
