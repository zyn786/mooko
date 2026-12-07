import { describe, expect, it } from "vitest"
import { paymentSchema } from "@/features/subscriptions/schemas"
import { billingEmailHtml, billingEmailSubject } from "@/features/subscriptions/email-templates"
import { priceOptions } from "@/features/subscriptions/pricing"
import { monthlyCounts, monthlyRevenuePkr, percentChange, revenuePeriodStarts, sumRevenuePkr } from "@/features/super-admin/revenue"
import { auditActionLabel, auditArea, auditFieldNames } from "@/features/super-admin/audit-labels"
import { planSchema } from "@/features/super-admin/schemas"

describe("paymentSchema", () => {
  const base = {
    restaurantId: "35290f5d-e768-4031-b2dc-8e3f0a467601",
    planId: "1de79260-974d-4d5e-80b4-8d0abc3834d3",
    methodId: "fe8e4291-2201-48ef-9abd-61079b974236",
    amount: "1000",
    currency: "PKR",
    interval: "monthly",
    reference: "TID-123",
    paymentDate: "",
    proofPath: "",
    note: "",
  }

  it("accepts a valid submission", () => {
    expect(paymentSchema.safeParse(base).success).toBe(true)
  })

  it("accepts any non-empty amount string (numeric validity is checked in the action)", () => {
    expect(paymentSchema.safeParse({ ...base, amount: "-5" }).success).toBe(true)
    expect(paymentSchema.safeParse({ ...base, amount: "" }).success).toBe(false)
  })

  it("rejects a short reference", () => {
    expect(paymentSchema.safeParse({ ...base, reference: "ab" }).success).toBe(false)
  })

  it("rejects a bad currency code", () => {
    expect(paymentSchema.safeParse({ ...base, currency: "pkr1" }).success).toBe(false)
  })

  it("rejects a bad payment date", () => {
    expect(paymentSchema.safeParse({ ...base, paymentDate: "03/12/2026" }).success).toBe(false)
  })

  it("requires a known billing interval", () => {
    expect(paymentSchema.safeParse({ ...base, interval: "yearly" }).success).toBe(true)
    expect(paymentSchema.safeParse({ ...base, interval: "weekly" }).success).toBe(false)
    expect(paymentSchema.safeParse({ ...base, interval: undefined }).success).toBe(false)
  })
})

describe("priceOptions", () => {
  it("offers the base period and an optional yearly price", () => {
    expect(priceOptions({ priceMinor: 250000, priceYearlyMinor: 2500000, billingPeriod: "monthly" })).toEqual([
      { interval: "monthly", amountMinor: 250000 },
      { interval: "yearly", amountMinor: 2500000 },
    ])
  })

  it("skips free prices so the trial plan can't be bought", () => {
    expect(priceOptions({ priceMinor: 0, priceYearlyMinor: null, billingPeriod: "monthly" })).toEqual([])
    expect(priceOptions({ priceMinor: 0, priceYearlyMinor: 2500000, billingPeriod: "monthly" })).toEqual([
      { interval: "yearly", amountMinor: 2500000 },
    ])
  })

  it("doesn't duplicate yearly for a yearly plan", () => {
    expect(priceOptions({ priceMinor: 2500000, priceYearlyMinor: 2400000, billingPeriod: "yearly" })).toEqual([
      { interval: "yearly", amountMinor: 2500000 },
    ])
  })
})

describe("revenue stats", () => {
  it("period starts use Pakistan time", () => {
    // 2026-12-31 20:00 UTC is already 1 Jan 2027 in Karachi.
    const { monthStart, yearStart } = revenuePeriodStarts(new Date("2026-12-31T20:00:00Z"))
    expect(monthStart.toISOString()).toBe("2026-12-31T19:00:00.000Z")
    expect(yearStart.toISOString()).toBe("2026-12-31T19:00:00.000Z")
  })

  it("sums PKR minor units into whole rupees, month within year", () => {
    const monthStart = new Date("2026-11-30T19:00:00Z")
    const rows = [
      { amount_minor: 250000, currency: "PKR", reviewed_at: "2026-12-02T10:00:00Z" },
      { amount_minor: 2500000, currency: "PKR", reviewed_at: "2026-03-01T10:00:00Z" },
      { amount_minor: 999, currency: "USD", reviewed_at: "2026-12-02T10:00:00Z" },
    ]
    expect(sumRevenuePkr(rows, monthStart)).toEqual({ month: 2500, year: 27500 })
  })

  it("ignores rows before the year start when one is given", () => {
    const rows = [
      { amount_minor: 100000, currency: "PKR", reviewed_at: "2025-11-15T10:00:00Z" },
      { amount_minor: 250000, currency: "PKR", reviewed_at: "2026-12-02T10:00:00Z" },
    ]
    const { monthStart, yearStart } = revenuePeriodStarts(new Date("2026-12-03T10:00:00Z"))
    expect(sumRevenuePkr(rows, monthStart, yearStart)).toEqual({ month: 2500, year: 2500 })
  })

  it("buckets six Pakistan-time months, oldest first", () => {
    const rows = [
      { amount_minor: 250000, currency: "PKR", reviewed_at: "2026-12-02T10:00:00Z" },
      // 30 Nov 20:00 UTC = 1 Dec 01:00 in Karachi → December
      { amount_minor: 100000, currency: "PKR", reviewed_at: "2026-11-30T20:00:00Z" },
      { amount_minor: 50000, currency: "PKR", reviewed_at: "2026-07-10T10:00:00Z" },
      { amount_minor: 99900, currency: "PKR", reviewed_at: "2026-05-10T10:00:00Z" }, // outside window
      { amount_minor: 999, currency: "USD", reviewed_at: "2026-12-02T10:00:00Z" },
    ]
    const trend = monthlyRevenuePkr(rows, new Date("2026-12-03T10:00:00Z"), 6)
    expect(trend.map((p) => p.label)).toEqual(["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"])
    expect(trend.map((p) => p.rupees)).toEqual([500, 0, 0, 0, 0, 3500])
  })

  it("counts sign-ups per Pakistan-time month", () => {
    const trend = monthlyCounts(
      ["2026-12-02T10:00:00Z", "2026-11-30T20:00:00Z", "2026-11-15T10:00:00Z", "2026-07-01T00:00:00Z", "2026-05-10T10:00:00Z"],
      new Date("2026-12-03T10:00:00Z"),
      6,
    )
    expect(trend.map((p) => p.label)).toEqual(["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"])
    // 30 Nov 20:00 UTC is 1 Dec in Karachi; May is outside the window.
    expect(trend.map((p) => p.count)).toEqual([1, 0, 0, 0, 1, 2])
  })

  it("percent change needs a baseline", () => {
    expect(percentChange(120, 100)).toBe(20)
    expect(percentChange(50, 100)).toBe(-50)
    expect(percentChange(5, 0)).toBeNull()
  })
})

describe("audit action labels", () => {
  it("reads like plain English", () => {
    expect(auditActionLabel("admin.revoke")).toBe("Admin access revoked")
    expect(auditActionLabel("subscription.insert")).toBe("Subscription added")
    expect(auditActionLabel("business_category.update")).toBe("Business category updated")
    expect(auditActionLabel("plan.delete")).toBe("Plan removed")
    expect(auditActionLabel("weird")).toBe("weird")
    expect(auditActionLabel("payment_verification.approve")).toBe("Payment approved")
    expect(auditActionLabel("payment_method.save")).toBe("Payment method saved")
    expect(auditActionLabel("access_point.delete")).toBe("QR / NFC code removed")
    expect(auditActionLabel("branch.delete")).toBe("Branch removed")
  })

  it("groups payment and menu actions into one area", () => {
    expect(auditArea("payment_method.update")).toBe("payment")
    expect(auditArea("menu_item.availability")).toBe("menu")
    expect(auditArea("plan.insert")).toBe("plan")
  })

  it("turns column names into words", () => {
    expect(auditFieldNames(["status", "ends_at", "is_active", "subscription_id", "reviewed_by"])).toEqual([
      "status",
      "end date",
      "active",
      "subscription",
      "reviewer",
    ])
  })
})

describe("billing emails", () => {
  it("trial reminder mentions the restaurant and days", () => {
    const e = { kind: "trial_reminder" as const, days: 10, endsAt: new Date("2026-12-13T00:00:00Z"), name: "Cafe X" }
    expect(billingEmailSubject(e)).toContain("10 days")
    expect(billingEmailHtml(e)).toContain("Cafe X")
  })

  it("payment rejected includes the reason", () => {
    const e = { kind: "payment_rejected" as const, reason: "proof unreadable", name: "Cafe X" }
    expect(billingEmailHtml(e)).toContain("proof unreadable")
  })

  it("all templates render", () => {
    const samples = [
      { kind: "trial_expired" as const, name: "A" },
      { kind: "paid_reminder" as const, days: 7, endsAt: new Date(), name: "A" },
      { kind: "subscription_expired" as const, name: "A" },
      { kind: "payment_submitted" as const, ref: "R1", amount: "PKR 1,000", name: "A" },
      { kind: "payment_approved" as const, plan: "Growth", name: "A" },
      { kind: "subscription_activated" as const, plan: "Growth", until: new Date(), name: "A" },
      { kind: "subscription_renewed" as const, plan: "Growth", until: new Date(), name: "A" },
      { kind: "admin_payment_submitted" as const, paymentId: "p1", ref: "R1", amount: "PKR 1,000", plan: "Growth", name: "A" },
    ]
    for (const s of samples) {
      expect(billingEmailSubject(s).length).toBeGreaterThan(3)
      expect(billingEmailHtml(s)).toContain("<!doctype html>")
    }
  })

  it("escapes owner-supplied values in detail rows", () => {
    const html = billingEmailHtml({ kind: "payment_submitted", ref: "<img src=x onerror=alert(1)>", amount: "PKR 1", name: "A" })
    expect(html).not.toContain("<img src=x")
    expect(html).toContain("&lt;img")
  })

  it("admin alert links to the payment review page", () => {
    const html = billingEmailHtml({
      kind: "admin_payment_submitted",
      paymentId: "abc-123",
      ref: "R1",
      amount: "PKR 1",
      plan: "Growth",
      name: "Cafe",
    })
    expect(html).toContain("/super-admin/payments/abc-123")
  })
})

describe("planSchema features", () => {
  const plan = {
    slug: "growth",
    name: "Growth",
    description: "",
    price: "2500",
    priceYearly: "",
    billingPeriod: "monthly",
    limits: { branches: "", menu_items: "", access_points: "", team_members: "" },
    isActive: true,
    sortOrder: "0",
  }

  it("splits one feature per line and drops blanks", () => {
    const r = planSchema.safeParse({ ...plan, features: "Digital menu\r\n\n  QR codes  \n" })
    expect(r.success && r.data.features).toEqual(["Digital menu", "QR codes"])
  })

  it("caps the list at 20", () => {
    const many = Array.from({ length: 21 }, (_, i) => `F${i}`).join("\n")
    expect(planSchema.safeParse({ ...plan, features: many }).success).toBe(false)
  })
})
