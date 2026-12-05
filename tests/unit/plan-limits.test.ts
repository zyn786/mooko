import { describe, expect, it } from "vitest"
import { formatLimit, limitReachedMessage, limitState, parsePlanLimits, parsePlanUsage } from "@/features/subscriptions/limits"
import { friendlyDbError } from "@/lib/errors"

describe("limitState", () => {
  it("prompts at 80% and 100%, never when unlimited", () => {
    expect(limitState({ used: 3, limit: 5 })).toBe("ok") // 60%
    expect(limitState({ used: 4, limit: 5 })).toBe("near") // 80%
    expect(limitState({ used: 5, limit: 5 })).toBe("full")
    expect(limitState({ used: 9, limit: 5 })).toBe("full") // over after a downgrade
    expect(limitState({ used: 0, limit: 0 })).toBe("full")
    expect(limitState({ used: 999, limit: null })).toBe("ok")
    expect(limitState({ used: 39, limit: 50 })).toBe("ok") // 78%
    expect(limitState({ used: 40, limit: 50 })).toBe("near")
    expect(limitState({ used: 79, limit: 100 })).toBe("ok") // 79%
    expect(limitState({ used: 80, limit: 100 })).toBe("near") // 80%
    expect(limitState({ used: 100, limit: 100 })).toBe("full") // 100%
    expect(limitState({ used: 101, limit: 100 })).toBe("full") // over
  })
})

describe("parsing", () => {
  it("reads plan_usage and treats malformed limits as unlimited", () => {
    const u = parsePlanUsage({
      branches: { used: 1, limit: 1 },
      menu_items: { used: 12, limit: null },
      team_members: { used: "x", limit: "5" },
    })
    expect(u.branches).toEqual({ used: 1, limit: 1 })
    expect(u.menu_items).toEqual({ used: 12, limit: null })
    expect(u.team_members).toEqual({ used: 0, limit: null })
    expect(u.access_points).toEqual({ used: 0, limit: null })
    expect(parsePlanUsage(null).branches).toEqual({ used: 0, limit: null })
  })

  it("reads plans.limits", () => {
    expect(parsePlanLimits({ branches: 3, menu_items: 150, team_members: -1 })).toEqual({
      branches: 3,
      menu_items: 150,
      team_members: null,
      access_points: null,
    })
  })
})

describe("messages", () => {
  it("formats limits", () => {
    expect(formatLimit("access_points", 25)).toBe("25 QR / NFC codes")
    expect(formatLimit("branches", 1)).toBe("1 branch")
    expect(formatLimit("menu_items", null)).toBe("Unlimited menu items")
  })

  it("maps the DB trigger error to a friendly message", () => {
    const msg = friendlyDbError({ code: "P0001", message: "plan_limit_reached", details: "access_points", hint: "5" })
    expect(msg).toContain("5 QR / NFC codes")
    expect(msg).toContain("keeps working")
    expect(limitReachedMessage("nonsense", "5")).toMatch(/limit/)
  })
})
