import type { Metadata } from "next"
import { Suspense } from "react"
import {
  ForbiddenState,
  NoRestaurantState,
  PageHeader,
  PageSkeleton,
} from "@/components/dashboard/page-states"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { InviteDialog } from "@/features/team/components/invite-dialog"
import { TeamList } from "@/features/team/components/team-list"
import { getTeam } from "@/features/team/queries"

export const metadata: Metadata = { title: "Team" }

export default function TeamPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Team />
    </Suspense>
  )
}

async function Team() {
  const access = await getRestaurantAccess()
  if (access.kind === "no-restaurant") return <NoRestaurantState isAdmin={access.ctx.isAdmin} />
  if (access.kind === "forbidden") return <ForbiddenState />

  const restaurantId = access.active.restaurant.id
  const isOwner = access.active.role === "owner"
  const members = await getTeam(restaurantId)

  return (
    <>
      <PageHeader
        title="Team"
        description={
          isOwner
            ? "Invite owners and managers to help run your restaurant."
            : "People with access to this restaurant. Only owners can change the team."
        }
        actions={isOwner ? <InviteDialog restaurantId={restaurantId} /> : null}
      />
      <TeamList members={members} currentUserId={access.ctx.user.id} canManage={isOwner} />
    </>
  )
}
