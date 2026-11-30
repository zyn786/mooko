import type { Metadata } from "next"
import { Suspense } from "react"
import { PlusIcon } from "lucide-react"
import {
  ForbiddenState,
  NoRestaurantState,
  PageHeader,
  PageSkeleton,
} from "@/components/dashboard/page-states"
import { Button } from "@/components/ui/button"
import { BranchDialog } from "@/features/branches/components/branch-dialog"
import { BranchList } from "@/features/branches/components/branch-list"
import { getBranches } from "@/features/branches/queries"
import { getRestaurantAccess } from "@/features/restaurants/context"

export const metadata: Metadata = { title: "Branches" }

export default function BranchesPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Branches />
    </Suspense>
  )
}

async function Branches() {
  const access = await getRestaurantAccess()
  if (access.kind === "no-restaurant") return <NoRestaurantState isAdmin={access.ctx.isAdmin} />
  if (access.kind === "forbidden") return <ForbiddenState />

  const restaurantId = access.active.restaurant.id
  const branches = await getBranches(restaurantId)

  return (
    <>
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
      <BranchList restaurantId={restaurantId} branches={branches} />
    </>
  )
}
