import { describe, expect, it } from "vitest"
import { planDateLabel } from "@/features/subscriptions/plan-date"

const now = new Date("2027-01-01T10:00:00Z").getTime()
const plan = (status: string, currentPeriodEnd: string | null, trialEndsAt: string | null = null) => ({ status, currentPeriodEnd, trialEndsAt })

describe("planDateLabel", () => {
  it("says no expiry for an account paid decades ahead", () => {
    expect(planDateLabel(plan("active", "2126-12-03T10:00:00Z"), now)).toBe("no expiry")
  })

  it("gives the day for trials, paid plans and overdue payments", () => {
    expect(planDateLabel(plan("trialing", null, "2027-01-10T10:00:00Z"), now)).toBe("ends 10 Jan")
    expect(planDateLabel(plan("active", "2027-01-12T10:00:00Z"), now)).toBe("renews 12 Jan")
    expect(planDateLabel(plan("past_due", "2026-12-28T10:00:00Z"), now)).toBe("was due 28 Dec")
  })

  it("says nothing without a plan or a date", () => {
    expect(planDateLabel(null, now)).toBeNull()
    expect(planDateLabel(plan("active", null), now)).toBeNull()
    expect(planDateLabel(plan("expired", "2026-12-28T10:00:00Z"), now)).toBeNull()
  })
})
