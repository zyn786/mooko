import type { Metadata } from "next"
import { Suspense } from "react"
import {
  ForbiddenState,
  NoRestaurantState,
  PageHeader,
  PageSkeleton,
} from "@/components/dashboard/page-states"
import { getBranches } from "@/features/branches/queries"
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
  const [members, branches] = await Promise.all([getTeam(restaurantId), getBranches(restaurantId)])

  return (
    <>
      <PageHeader
        title="Team"
        description={
          isOwner
            ? "Invite owners, managers and staff. Staff can only mark menu items sold out and read feedback."
            : "People with access to this restaurant. Only owners can change the team."
        }
        actions={isOwner ? <InviteDialog restaurantId={restaurantId} /> : null}
      />
      <TeamList
        members={members}
        currentUserId={access.ctx.user.id}
        canManage={isOwner}
        branches={branches.map((b) => ({ id: b.id, name: b.name }))}
      />
    </>
  )
}
