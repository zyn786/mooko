import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { ChevronLeftIcon, GiftIcon } from "lucide-react"
import { EmptyState, ForbiddenState, NoRestaurantState, PageHeader } from "@/components/dashboard/page-states"
import { TeamListSkeleton } from "@/components/dashboard/page-skeletons"
import { getBranches } from "@/features/branches/queries"
import { CounterLoyalty } from "@/features/loyalty/components/counter-loyalty"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { getPrograms, isLoyaltyEnabled } from "@/lib/engines/loyalty"

export const metadata: Metadata = { title: "Scan a card" }

export default function LoyaltyScanPage() {
  if (!isLoyaltyEnabled()) notFound()
  return (
    <>
      <Link
        href="/dashboard/loyalty"
        className="pressable -ml-2 inline-flex min-h-11 items-center gap-1 rounded-xl px-2 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ChevronLeftIcon className="size-4" aria-hidden />
        Loyalty
      </Link>
      <PageHeader title="Scan a card" description="Scan the QR on the guest's phone, or type the code under it." />
      <Suspense fallback={<TeamListSkeleton />}>
        <Content />
      </Suspense>
    </>
  )
}

async function Content() {
  const access = await getRestaurantAccess(["owner", "manager"])
  if (access.kind === "no-restaurant") return <NoRestaurantState isAdmin={access.ctx.isAdmin} />
  if (access.kind === "forbidden") return <ForbiddenState />
  const restaurantId = access.active.restaurant.id
  const [programs, branches] = await Promise.all([getPrograms(restaurantId), getBranches(restaurantId)])
  if (!programs.some((p) => p.kind === "stamp_card")) {
    return (
      <EmptyState
        icon={<GiftIcon className="size-5" aria-hidden />}
        title="No stamp card yet"
        body="Set up your stamp card on the Loyalty page first."
      />
    )
  }
  return (
    <div className="mx-auto max-w-md rounded-3xl border bg-white p-4 sm:p-6">
      <CounterLoyalty branches={branches.map((b) => ({ id: b.id, name: b.name }))} />
    </div>
  )
}
