import { describe, expect, it } from "vitest"
import { isNavActive, NAV_GROUPS, navForRole, tabHrefsFor } from "@/components/dashboard/nav-config"

const hrefs = (role: "owner" | "manager" | "staff") => navForRole(role).flatMap((g) => g.items.map((i) => i.href))

describe("phone tab bar", () => {
  it("keeps the V1 tabs while orders are off", () => {
    expect(tabHrefsFor(navForRole("owner"))).toEqual(["/dashboard", "/dashboard/menu", "/dashboard/qr", "/dashboard/feedback"])
  })

  it("gives Orders a tab when orders are on, with at most four tabs next to More", () => {
    const on = { orders: true, loyalty: true }
    expect(tabHrefsFor(navForRole("owner", on))).toEqual(["/dashboard", "/dashboard/orders", "/dashboard/menu", "/dashboard/feedback"])
    expect(tabHrefsFor(navForRole("staff", on))).toEqual(["/dashboard/menu", "/dashboard/feedback"])
  })
})

describe("dashboard navigation", () => {
  // Owner decision 2026-12-18 (UX audit Step 8): Team lives under Settings, not in the sidebar.
  it("keeps Team out of the sidebar; Settings is there for owners and managers only", () => {
    for (const role of ["owner", "manager", "staff"] as const) expect(hrefs(role)).not.toContain("/dashboard/staff")
    expect(hrefs("owner")).toContain("/dashboard/settings")
    expect(hrefs("manager")).toContain("/dashboard/settings")
    expect(hrefs("staff")).not.toContain("/dashboard/settings")
  })

  // Owner request 2027-01-01: the restaurant profile has its own entry (it was under Settings).
  it("lists the restaurant profile for owners and managers, highlighted on its own page", () => {
    expect(hrefs("owner")).toContain("/dashboard/profile")
    expect(hrefs("manager")).toContain("/dashboard/profile")
    expect(hrefs("staff")).not.toContain("/dashboard/profile")
    const items = NAV_GROUPS.flatMap((g) => g.items)
    expect(items.filter((i) => isNavActive(i, "/dashboard/profile")).map((i) => i.label)).toEqual(["Profile"])
  })

  it("highlights Settings on the pages it hosts", () => {
    const items = NAV_GROUPS.flatMap((g) => g.items)
    for (const path of ["/dashboard/staff", "/dashboard/settings/account"]) {
      expect(items.filter((i) => isNavActive(i, path)).map((i) => i.label)).toEqual(["Settings"])
    }
  })
})
