import { describe, expect, it } from "vitest"
import { PROFILE_SECTIONS, profileTab } from "@/features/restaurants/schemas"

describe("profile tabs", () => {
  it("has six tabs: Socials after Details (D45), Locations replaces Branches", () => {
    expect(PROFILE_SECTIONS).toEqual(["details", "socials", "hours", "wifi", "locations", "sections"])
  })

  it("opens the tab a ?tab= value names, old names included", () => {
    expect(profileTab("hours")).toBe("hours")
    expect(profileTab("socials")).toBe("socials")
    expect(profileTab("social")).toBe("socials")
    expect(profileTab("branches")).toBe("locations")
    expect(profileTab("nope")).toBeNull()
    expect(profileTab(undefined)).toBeNull()
    expect(profileTab(["hours"])).toBeNull()
  })
})
