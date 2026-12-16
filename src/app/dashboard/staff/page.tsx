import type { Metadata } from "next"
import { Suspense } from "react"
import { ForbiddenState, NoRestaurantState, PageHeader } from "@/components/dashboard/page-states"
import { SettingsBack } from "@/components/dashboard/settings-back"
import { getBranches } from "@/features/branches/queries"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { PlanLimitNotice } from "@/features/subscriptions/components/plan-limit-notice"
import { getPlanUsage } from "@/features/subscriptions/queries"
import { InviteDialog } from "@/features/team/components/invite-dialog"
import { TeamList } from "@/features/team/components/team-list"
import { getTeam } from "@/features/team/queries"
import { CounterStaffSection } from "@/features/identity/components/counter-staff-section"
import { isAnalyticsEnabled } from "@/lib/engines/analytics"
import { isIdentityEnabled } from "@/lib/engines/identity"
import { TeamListSkeleton } from "@/components/dashboard/page-skeletons"

export const metadata: Metadata = { title: "Team" }

export default function TeamPage() {
  return (
    <Suspense fallback={<TeamListSkeleton />}>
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
  const [members, branches, usage] = await Promise.all([
    getTeam(restaurantId),
    getBranches(restaurantId),
    getPlanUsage(restaurantId),
  ])

  return (
    <>
      <SettingsBack />
      <PageHeader
        title="Team"
        description={
          isOwner
            ? "Invite owners, managers and staff. Staff can only mark menu items sold out and read feedback."
            : "People with access to this restaurant. Only owners can change the team."
        }
        actions={isOwner ? <InviteDialog restaurantId={restaurantId} /> : null}
      />
      <PlanLimitNotice kind="team_members" usage={usage?.team_members} canUpgrade={isOwner} className="mb-6" />
      <TeamList
        members={members}
        currentUserId={access.ctx.user.id}
        canManage={isOwner}
        branches={branches.map((b) => ({ id: b.id, name: b.name }))}
        managerBranches={isAnalyticsEnabled()}
      />
      {/* V2 identity: owners and managers manage counter staff (staff.manage). */}
      {isIdentityEnabled() ? (
        <CounterStaffSection restaurantId={restaurantId} branches={branches.map((b) => ({ id: b.id, name: b.name }))} />
      ) : null}
    </>
  )
}
