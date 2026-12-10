import type { Metadata } from "next"
import { CtaBand, MarketingShell, PageIntro } from "@/components/marketing/blocks"
import { BillingExplainer, PlanCards, PricingFaq } from "@/components/marketing/sections"

export const metadata: Metadata = {
  title: "Pricing",
  description: "Mooko plans in PKR: Starter, Growth and Chain. 30-day free trial, no setup fee, cancel anytime.",
  alternates: { canonical: "/pricing" },
}

export default function PricingPage() {
  return (
    <MarketingShell>
      <PageIntro eyebrow="Pricing" title="Simple plans. No surprises.">
        Every plan includes the full guest page. Plans differ by branches, menu items, team members and QR/NFC codes.
      </PageIntro>
      {/* ed-wrap: the plan carousel bleeds by exactly --ed-pad, so the side padding must match it. */}
      <section aria-labelledby="plans-title">
        <div className="ed-wrap">
          {/* Keeps heading order h1 → h2 → h3 (plan names). */}
          <h2 id="plans-title" className="sr-only">
            Plans
          </h2>
          <PlanCards />
        </div>
      </section>
      <BillingExplainer />
      <PricingFaq />
      <CtaBand />
    </MarketingShell>
  )
}
