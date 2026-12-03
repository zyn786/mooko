import { describe, expect, it } from "vitest"
import { paymentSchema } from "@/features/subscriptions/schemas"
import { billingEmailHtml, billingEmailSubject } from "@/features/subscriptions/email-templates"

describe("paymentSchema", () => {
  const base = {
    restaurantId: "35290f5d-e768-4031-b2dc-8e3f0a467601",
    planId: "1de79260-974d-4d5e-80b4-8d0abc3834d3",
    methodId: "fe8e4291-2201-48ef-9abd-61079b974236",
    amount: "1000",
    currency: "PKR",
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
    ]
    for (const s of samples) {
      expect(billingEmailSubject(s).length).toBeGreaterThan(3)
      expect(billingEmailHtml(s)).toContain("<!doctype html>")
    }
  })
})
