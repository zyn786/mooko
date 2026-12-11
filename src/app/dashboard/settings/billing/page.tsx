import type { Metadata } from "next"
import { Suspense } from "react"
import { PageHeader } from "@/components/dashboard/page-states"
import { SettingsBack } from "@/components/dashboard/settings-back"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { BillingClient, TrialCard } from "@/features/subscriptions/components/billing-client"
import { getBillingData } from "@/features/subscriptions/queries"
import { BillingSkeleton } from "@/components/dashboard/page-skeletons"

export const metadata: Metadata = { title: "Subscription & billing" }

export default function BillingPage() {
  return (
    <>
      <SettingsBack />
      <PageHeader title="Subscription & billing" description="Free trial, plans and manual payment." />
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

  const data = await getBillingData(access.active.restaurant.id)
  return (
    <div className="space-y-6">
      <TrialCard data={data} now={data.now} />
      <BillingClient restaurantId={access.active.restaurant.id} data={data} />
    </div>
  )
}
