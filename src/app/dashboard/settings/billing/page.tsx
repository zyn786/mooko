import type { Metadata } from "next"
import { Suspense } from "react"
import { LockIcon } from "lucide-react"
import { PageHeader } from "@/components/dashboard/page-states"
import { SettingsBack } from "@/components/dashboard/settings-back"
import { SUPPORT_EMAIL } from "@/config/site"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { getRestaurant } from "@/features/restaurants/queries"
import { BillingClient, TrialCard } from "@/features/subscriptions/components/billing-client"
import { getBillingData } from "@/features/subscriptions/queries"
import { BillingSkeleton } from "@/components/dashboard/page-skeletons"

export const metadata: Metadata = { title: "Plan & billing" }

const COUNTRY_NAMES: Record<string, string> = { PK: "Pakistan" }

export default function BillingPage() {
  return (
    <>
      <SettingsBack />
      <PageHeader title="Plan & billing" description="Your plan, payments, currency and country." />
      <Suspense fallback={<BillingSkeleton />}>
        <Content />
      </Suspense>
    </>
  )
}

async function Content() {
  const access = await getRestaurantAccess(["owner"])
  if (access.kind === "no-restaurant") return <p className="text-sm text-muted-foreground">No restaurant yet.</p>
  if (access.kind === "forbidden") return <p className="text-sm text-muted-foreground">Only the owner manages billing.</p>

  const [data, restaurant] = await Promise.all([
    getBillingData(access.active.restaurant.id),
    getRestaurant(access.active.restaurant.id),
  ])
  return (
    <div className="space-y-6">
      <TrialCard data={data} now={data.now} />
      <BillingClient restaurantId={access.active.restaurant.id} data={data} />
      {restaurant ? (
        // Moved from Notifications & region (UX audit Step 8): fixed per restaurant, changed by support only.
        <section aria-labelledby="region-title" className="space-y-3">
          <h2 id="region-title" className="font-heading text-lg font-bold">
            Currency and country
          </h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            {[
              ["Currency", restaurant.currency],
              ["Country", COUNTRY_NAMES[restaurant.country] ?? restaurant.country],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-3 rounded-xl border bg-white px-4 py-3">
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
                <LockIcon className="size-4 shrink-0 text-muted-foreground" aria-label="Locked" />
              </div>
            ))}
          </dl>
          <p className="text-sm text-muted-foreground">
            Locked so prices and reports stay consistent. To change them, email{" "}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-foreground underline underline-offset-2">
              {SUPPORT_EMAIL}
            </a>
            .
          </p>
        </section>
      ) : null}
    </div>
  )
}
