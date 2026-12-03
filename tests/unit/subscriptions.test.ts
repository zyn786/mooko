import { describe, expect, it } from "vitest"
import { paymentSchema } from "@/features/subscriptions/schemas"
import { billingEmailHtml, billingEmailSubject } from "@/features/subscriptions/email-templates"
import { priceOptions } from "@/features/subscriptions/pricing"
import { revenuePeriodStarts, sumRevenuePkr } from "@/features/super-admin/revenue"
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
    const html = billingEmailHtml({ kind: "admin_payment_submitted", paymentId: "abc-123", ref: "R1", amount: "PKR 1", plan: "Growth", name: "Cafe" })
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
