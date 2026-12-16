import { describe, expect, it } from "vitest"
import { isNavActive, NAV_GROUPS, navForRole } from "@/components/dashboard/nav-config"

const hrefs = (role: "owner" | "manager" | "staff") => navForRole(role).flatMap((g) => g.items.map((i) => i.href))

describe("dashboard navigation", () => {
  it("shows Team to owners and managers, not staff", () => {
    expect(hrefs("owner")).toContain("/dashboard/staff")
    expect(hrefs("manager")).toContain("/dashboard/staff")
    expect(hrefs("staff")).not.toContain("/dashboard/staff")
  })

  it("highlights Team, not Settings, on the team page", () => {
    const items = NAV_GROUPS.flatMap((g) => g.items)
    const active = items.filter((i) => isNavActive(i, "/dashboard/staff")).map((i) => i.label)
    expect(active).toEqual(["Team"])
    expect(items.filter((i) => isNavActive(i, "/dashboard/profile")).map((i) => i.label)).toEqual(["Settings"])
  })
})
