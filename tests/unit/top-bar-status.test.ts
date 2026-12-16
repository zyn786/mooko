import { describe, expect, it } from "vitest"
import { nextNote, pageNote } from "@/components/dashboard/top-bar-status"
import type { BillingData } from "@/features/subscriptions/queries"

const done = {
  slug: "cafe",
  status: "active" as const,
  is_published: true,
  logo_url: "l",
  cover_url: "c",
  description: "d",
  phone: "p",
  email: null,
  address: "a",
  google_review_url: "g",
}
const NOW = Date.parse("2026-12-16T00:00:00Z")
const billing = (sub: Partial<NonNullable<BillingData["subscription"]>> | null, payments: { status: string }[] = []) =>
  ({ now: NOW, subscription: sub, payments }) as unknown as BillingData

describe("pageNote", () => {
  it("follows the guest rule", () => {
    expect(pageNote(done, true, true)).toMatchObject({ tone: "live", href: "/b/cafe", external: true })
    expect(pageNote(done, false, true)).toMatchObject({ tone: "danger", href: "/dashboard/settings/billing" })
    expect(pageNote(done, false, false).href).toBeUndefined()
    expect(pageNote({ ...done, is_published: false }, true, true).label).toBe("Page not published")
    expect(pageNote({ ...done, status: "pending" }, true, true).label).toBe("Waiting for Mooko approval")
    expect(pageNote({ ...done, status: "suspended" }, true, true).tone).toBe("danger")
  })
})

describe("nextNote", () => {
  it("puts a payment under review first", () => {
    expect(nextNote(done, billing({ status: "trialing" }, [{ status: "under_review" }]), true)?.label).toBe(
      "Payment under review",
    )
  })
  it("counts trial days, warning in the last 3", () => {
    const ends = (days: number) => new Date(NOW + days * 86_400_000).toISOString()
    expect(nextNote(done, billing({ status: "trialing", trialEndsAt: ends(10) }), true)).toMatchObject({
      tone: "info",
      label: "Free trial: 10 days left",
    })
    expect(nextNote(done, billing({ status: "trialing", trialEndsAt: ends(1) }), true)?.label).toBe("Free trial: 1 day left")
    expect(nextNote(done, billing({ status: "trialing", trialEndsAt: ends(2) }), true)?.tone).toBe("warn")
  })
  it("falls back to the next setup step, only for owners and managers", () => {
    expect(nextNote({ ...done, cover_url: null }, null, true)?.label).toBe("Next: Add a cover photo")
    expect(nextNote({ ...done, cover_url: null }, null, false)).toBeNull()
    expect(nextNote(done, billing({ status: "active" }), true)).toBeNull()
  })
})
