// Pure pricing helpers shared by the billing UI and unit tests (no server imports).

export type BillingInterval = "monthly" | "yearly" | "one_time"
export type PriceOption = { interval: BillingInterval; amountMinor: number }

/**
 * Purchasable price options for a plan: its base period plus an optional yearly price.
 * Free prices are skipped, so the trial plan can never be bought. The server
 * (submit_payment) applies the same rule and is the source of truth.
 */
export function priceOptions(plan: {
  priceMinor: number
  priceYearlyMinor: number | null
  billingPeriod: string
}): PriceOption[] {
  const base = plan.billingPeriod as BillingInterval
  const options: PriceOption[] = []
  if (plan.priceMinor > 0) options.push({ interval: base, amountMinor: plan.priceMinor })
  if (base !== "yearly" && plan.priceYearlyMinor != null && plan.priceYearlyMinor > 0) {
    options.push({ interval: "yearly", amountMinor: plan.priceYearlyMinor })
  }
  return options
}
