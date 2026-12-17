import type { Metadata } from "next"
import { notFound, permanentRedirect } from "next/navigation"
import { Suspense } from "react"
import { ForbiddenState, NoRestaurantState, PageHeader } from "@/components/dashboard/page-states"
import { Skeleton } from "@/components/ui/skeleton"
import { BroadcastsPanel } from "@/features/broadcasts/components/broadcasts-panel"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { isLoyaltyEnabled } from "@/lib/engines/loyalty"
import { isBroadcastsEnabled } from "@/lib/engines/notification"

export const metadata: Metadata = { title: "Broadcasts" }

/**
 * V2 broadcasts (M9). With the loyalty engine on they live on Loyalty → Messages (owner decision,
 * UX audit Step 13), so this address 308s there; broadcasts don't need loyalty, so without it they
 * keep this page.
 */
export default function BroadcastsPage() {
  if (!isBroadcastsEnabled()) notFound()
  if (isLoyaltyEnabled()) permanentRedirect("/dashboard/loyalty?tab=messages")
  return (
    <>
      <PageHeader title="Broadcasts" description="Send news or an offer to guests who asked you for offers." />
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
        <BroadcastsContent />
      </Suspense>
    </>
  )
}

async function BroadcastsContent() {
  const access = await getRestaurantAccess()
  if (access.kind === "no-restaurant") return <NoRestaurantState isAdmin={access.ctx.isAdmin} />
  if (access.kind === "forbidden") return <ForbiddenState />
  return <BroadcastsPanel restaurant={access.active.restaurant} />
}
