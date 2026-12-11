import type { Metadata } from "next"
import { Suspense } from "react"
import { PlusIcon } from "lucide-react"
import { ForbiddenState, NoRestaurantState, PageHeader } from "@/components/dashboard/page-states"
import { SettingsBack } from "@/components/dashboard/settings-back"
import { Button } from "@/components/ui/button"
import { BranchDialog } from "@/features/branches/components/branch-dialog"
import { BranchList } from "@/features/branches/components/branch-list"
import { getBranchStaffCounts, getBranches } from "@/features/branches/queries"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { PlanLimitNotice } from "@/features/subscriptions/components/plan-limit-notice"
import { getPlanUsage } from "@/features/subscriptions/queries"
import { TeamListSkeleton } from "@/components/dashboard/page-skeletons"

export const metadata: Metadata = { title: "Branches" }

export default function BranchesPage() {
  return (
    <Suspense fallback={<TeamListSkeleton grid />}>
      <Branches />
    </Suspense>
  )
}

async function Branches() {
  const access = await getRestaurantAccess()
  if (access.kind === "no-restaurant") return <NoRestaurantState isAdmin={access.ctx.isAdmin} />
  if (access.kind === "forbidden") return <ForbiddenState />

  const restaurantId = access.active.restaurant.id
  const [branches, usage, staff] = await Promise.all([
    getBranches(restaurantId),
    getPlanUsage(restaurantId),
    getBranchStaffCounts(restaurantId),
  ])

  return (
    <>
      <SettingsBack />
      <PageHeader
        title="Branches"
        description="Each location of your restaurant."
        actions={
          <BranchDialog
            restaurantId={restaurantId}
            trigger={
              <Button className="h-11">
                <PlusIcon aria-hidden />
                Add branch
              </Button>
            }
          />
        }
      />
      <PlanLimitNotice kind="branches" usage={usage?.branches} canUpgrade={access.active.role === "owner"} className="mb-6" />
      <BranchList
        restaurantId={restaurantId}
        branches={branches.map((b) => ({ ...b, staffCount: staff.get(b.id) ?? 0 }))}
      />
    </>
  )
}
