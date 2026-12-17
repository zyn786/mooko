import Link from "next/link"
import { Suspense } from "react"
import { BadgeCheckIcon, CheckIcon, ChevronDownIcon, ReceiptTextIcon, StoreIcon } from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { getPublicPlans, type PublicPlan } from "@/features/marketing/queries"
import { formatMoney } from "@/lib/money"
import { CARD } from "./blocks"

/* Plan cards (home + /pricing) and the /pricing page's billing explainer and FAQ. */
/* ---------------- Pricing ---------------- */

const PERIOD: Record<string, string> = { monthly: "month", yearly: "year", quarterly: "quarter" }
// Everything below exists in V1 and is included on every plan. Plans differ only by limits,
// so cards list only the limits and this shows once under them ("Every plan includes").
const INCLUDED = [
  "your restaurant page",
  "digital menu with photos",
  "Wi-Fi, location and hours",
  "private guest feedback",
  "print-ready QR table cards",
]
/**
 * Plan cards (async, streamed). Used on / and /pricing. Three across from 1025px; below that a
 * horizontal scroll-snap carousel (editorial.css `.ed-plans`); `stacked` lists them top to bottom
 * instead (the /pricing page). Needs an `.ed` ancestor.
 */
export function PlanCards({ stacked = false }: { stacked?: boolean } = {}) {
  return (
    <Suspense
      fallback={
        <div className="grid gap-5 lg:grid-cols-3" aria-busy="true" aria-label="Loading plans">
          <Skeleton className="h-96 rounded-[28px]" />
          <Skeleton className="h-96 rounded-[28px] max-lg:hidden" />
          <Skeleton className="h-96 rounded-[28px] max-lg:hidden" />
        </div>
      }
    >
      <Plans stacked={stacked} />
    </Suspense>
  )
}

async function Plans({ stacked }: { stacked: boolean }) {
  const plans = await getPublicPlans()
  if (plans.length === 0) {
    return (
      <p className="ed-card p-8 text-center text-muted-foreground">
        Plans are being finalised.{" "}
        <a href="#contact" className="font-semibold text-foreground underline underline-offset-4">
          Contact us
        </a>{" "}
        for a quote.
      </p>
    )
  }
  const featuredId = (plans.find((p) => p.isFeatured) ?? (plans.length > 1 ? plans[1] : undefined))?.id ?? null
  return (
    <>
      <ul className={stacked ? "ed-plans ed-plans--stack" : "ed-plans"} style={{ "--n": plans.length } as React.CSSProperties} aria-label="Plans">
        {plans.map((plan) => (
          <PlanCard key={plan.id} plan={plan} featured={plan.id === featuredId} />
        ))}
      </ul>
      <p className="mt-6 text-[16px] text-muted-foreground">
        <span className="font-semibold text-foreground">Every plan includes:</span> {INCLUDED.join(", ")}.
      </p>
    </>
  )
}
function perBranch(plan: PublicPlan) {
  const b = plan.limits.branches
  if (plan.contactSales || !b || b < 2 || plan.priceMinor <= 0) return null
  // Rounded to the nearest PKR 100: "about PKR 1,000 per branch".
  const each = Math.round(plan.priceMinor / b / 10000) * 10000
  return `About ${formatMoney(each)} per branch`
}

/** Label left, value right (the four plan limits). */
function limitRows(plan: PublicPlan): [string, string][] {
  const labels = ["Branches", "Menu items", "Team members", "QR/NFC codes"]
  if (plan.contactSales) return labels.map((l, i) => [l, i === 0 ? "As needed" : "Agreed"])
  const l = plan.limits
  const v = (n: number | undefined) => (n === undefined ? "Unlimited" : n.toLocaleString("en-US"))
  return [
    [labels[0]!, v(l.branches)],
    [labels[1]!, v(l.menu_items)],
    [labels[2]!, v(l.team_members)],
    [labels[3]!, v(l.access_points)],
  ]
}

function PlanCard({ plan, featured }: { plan: PublicPlan; featured: boolean }) {
  const per = perBranch(plan)
  const rows = limitRows(plan)
  const headingId = `plan-${plan.slug}`
  return (
    <li
      aria-labelledby={headingId}
      className={cn(
        "reveal-once flex min-w-0 rounded-[28px] max-sm:rounded-[22px]",
        featured ? "bg-brand-black text-white shadow-[0_24px_48px_-24px_rgb(17_17_17/0.5)]" : "ed-card",
      )}
    >
      <div className="flex flex-1 flex-col p-7 max-sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h3 id={headingId} className="font-heading text-[22px] font-extrabold tracking-[-0.02em]">
            {plan.name}
          </h3>
          {featured ? (
            <span className="rounded-full bg-brand-lime px-3 py-1 text-[12px] font-bold text-brand-black">Most popular</span>
          ) : null}
        </div>
        {plan.description ? (
          <p className={cn("mt-1 text-[15px]", featured ? "text-white/70" : "text-muted-foreground")}>{plan.description}</p>
        ) : null}
        <p className="mt-6 flex flex-wrap items-baseline gap-x-1.5">
          {plan.contactSales ? (
            <span className="ed-price font-heading leading-none font-extrabold tracking-[-0.04em]">Custom</span>
          ) : (
            <>
              <span className="ed-price font-heading leading-none font-extrabold tracking-[-0.04em] tabular-nums">
                {formatMoney(plan.priceMinor)}
              </span>
              <span className={featured ? "text-white/70" : "text-muted-foreground"}>
                / {PERIOD[plan.billingPeriod] ?? plan.billingPeriod}
              </span>
            </>
          )}
        </p>
        <p className={cn("mt-2 min-h-5 text-[14px] font-medium", featured ? "text-white/70" : "text-muted-foreground")}>
          {plan.contactSales ? "Priced for your group" : per}
        </p>
        <dl className={cn("mt-6 flex-1 border-t text-[15px]", featured ? "border-white/12" : "border-black/10")}>
          {rows.map(([label, value]) => (
            <div key={label} className={cn("flex items-center justify-between gap-4 border-b py-3", featured ? "border-white/12" : "border-black/10")}>
              <dt className={featured ? "text-white/70" : "text-muted-foreground"}>{label}</dt>
              <dd className="font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <Button
          asChild
          size="lg"
          className={cn(
            "mt-8 h-12 rounded-full text-base",
            featured
              ? "bg-brand-lime text-brand-black hover:bg-brand-lime-strong"
              : "bg-brand-black text-white hover:bg-brand-black/90",
          )}
        >
          {plan.contactSales ? (
            <a href="#contact">
              Contact us <span className="sr-only">about the {plan.name} plan</span>
            </a>
          ) : (
            <Link href="/register">
              Start free trial <span className="sr-only">on {plan.name}</span>
            </Link>
          )}
        </Button>
      </div>
    </li>
  )
}

const BILLING_STEPS = [
  {
    icon: StoreIcon,
    title: "Sign up and go live",
    body: "Your page is live straight away with a 30-day free trial. No card needed.",
  },
  {
    icon: BadgeCheckIcon,
    title: "Choose your plan",
    body: "Pick Starter or Growth in Billing whenever you're ready. For Chain, we agree limits and a price with you.",
  },
  {
    icon: ReceiptTextIcon,
    title: "Pay and send the receipt",
    body: "Pay by bank transfer or mobile wallet and upload the receipt. We verify it, usually within one working day.",
  },
]

/** /pricing: how billing works, in three steps. */
export function BillingExplainer() {
  return (
    <section aria-labelledby="billing-title" className="safe-px py-16 sm:py-20">
      <div className="mx-auto max-w-6xl">
        <h2 id="billing-title" className="reveal text-3xl font-extrabold text-balance sm:text-4xl">
          How billing works
        </h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-3 [&>li]:min-w-0">
          {BILLING_STEPS.map((s, i) => (
            <li key={s.title} className={cn("reveal p-6", CARD)}>
              <div className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-black text-white">
                  <s.icon className="size-5" aria-hidden />
                </span>
                <span className="text-sm font-semibold text-foreground/70">Step {i + 1}</span>
              </div>
              <h3 className="mt-4 text-lg font-bold">{s.title}</h3>
              <p className="mt-1 text-base text-muted-foreground">{s.body}</p>
            </li>
          ))}
        </ol>
        <p className="reveal mt-6 inline-flex items-center gap-2 text-base font-semibold">
          <CheckIcon className="size-4" aria-hidden /> No setup fee. Cancel anytime.
        </p>
      </div>
    </section>
  )
}

const PRICING_FAQ = [
  {
    q: "What happens when I reach a limit?",
    a: "You can't add more of that thing (for example a new QR code) until you upgrade or remove one. Everything you already have keeps working: we never hide menus or switch off codes. You'll see a heads-up in your dashboard at 80%.",
  },
  {
    q: "Can I switch plans?",
    a: "Yes, any time from Billing. An upgrade applies as soon as your payment is verified. If you move to a smaller plan while you're over its limits, nothing is removed; you just can't add more until you're back under.",
  },
  {
    q: "How does invoicing work?",
    a: "Plans are billed monthly in PKR. Billing shows the exact amount and our bank and wallet details. Pay, upload the receipt, and we verify it, usually within one working day. Chain plans are invoiced directly by our team.",
  },
  {
    q: "What happens after the free trial?",
    a: "Your 30-day trial includes everything. Choose a plan before it ends to stay online. If a payment is late, your page keeps working for a 7-day grace period first.",
  },
]

export function PricingFaq() {
  return (
    <section aria-labelledby="pricing-faq-title" className="safe-px pb-16 sm:pb-20">
      <div className="mx-auto max-w-3xl">
        <h2 id="pricing-faq-title" className="reveal text-3xl font-extrabold text-balance sm:text-4xl">
          Questions
        </h2>
        <div className={cn("mt-6 divide-y divide-black/[0.06] overflow-hidden", CARD)}>
          {PRICING_FAQ.map((f) => (
            <details key={f.q} className="group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDownIcon
                  className="size-5 shrink-0 text-foreground/60 transition-transform group-open:rotate-180"
                  aria-hidden
                />
              </summary>
              <p className="px-5 pb-5 text-base text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

