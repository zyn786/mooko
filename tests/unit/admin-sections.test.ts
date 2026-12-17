import { describe, expect, it } from "vitest"
import { ADMIN_SECTIONS, isAdminTabActive } from "@/features/super-admin/sections"

describe("Super Admin sections (UX audit Step 15)", () => {
  it("covers every former sidebar page once, under four tabbed sections", () => {
    const hrefs = Object.values(ADMIN_SECTIONS).flatMap((s) => s.tabs.map((t) => t.href))
    expect(new Set(hrefs).size).toBe(hrefs.length)
    expect(hrefs.sort()).toEqual(
      [
        "/super-admin",
        "/super-admin/inbox",
        "/super-admin/payments",
        "/super-admin/payment-settings",
        "/super-admin/subscriptions",
        "/super-admin/plans",
        "/super-admin/brand-page",
        "/super-admin/categories",
        "/super-admin/users",
        "/super-admin/audit-logs",
        "/super-admin/events",
      ].sort(),
    )
  })

  it("marks only Event deliveries as needing V2 events", () => {
    const flagged = Object.values(ADMIN_SECTIONS).flatMap((s) => s.tabs.filter((t) => t.v2Events).map((t) => t.href))
    expect(flagged).toEqual(["/super-admin/events"])
  })

  it("matches the overview exactly and other tabs with their sub-pages", () => {
    expect(isAdminTabActive("/super-admin", "/super-admin")).toBe(true)
    expect(isAdminTabActive("/super-admin/inbox", "/super-admin")).toBe(false)
    expect(isAdminTabActive("/super-admin/payments/abc", "/super-admin/payments")).toBe(true)
    expect(isAdminTabActive("/super-admin/payment-settings", "/super-admin/payments")).toBe(false)
  })
})
