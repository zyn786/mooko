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
import { DevicesSection } from "@/features/identity/components/devices-section"
import { RecentAuthNotice } from "@/features/identity/components/recent-auth-notice"
import { isAnalyticsEnabled } from "@/lib/engines/analytics"
import { hasRecentAuth, isIdentityEnabled } from "@/lib/engines/identity"
import { TeamListSkeleton } from "@/components/dashboard/page-skeletons"

/** "Team & devices" while V2 identity is on (counter staff and devices live here, Step 12). */
const pageTitle = () => (isIdentityEnabled() ? "Team & devices" : "Team")

export function generateMetadata(): Metadata {
  return { title: pageTitle() }
}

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
  const identity = isIdentityEnabled()
  const [members, branches, usage, recent] = await Promise.all([
    getTeam(restaurantId),
    getBranches(restaurantId),
    getPlanUsage(restaurantId),
    identity ? hasRecentAuth() : false,
  ])
  const branchList = branches.map((b) => ({ id: b.id, name: b.name }))

  return (
    <>
      <SettingsBack />
      <PageHeader
        title={pageTitle()}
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
        branches={branchList}
        managerBranches={isAnalyticsEnabled()}
      />
      {/* V2 identity: owners and managers manage counter staff and devices (staff.manage). One
          emailed code unlocks both: adding staff, changing PINs and registering this device. */}
      {identity ? (
        <>
          {recent ? null : (
            <div className="mt-10">
              <RecentAuthNotice next="/dashboard/staff" what="add counter staff, change PINs or register this device" />
            </div>
          )}
          <CounterStaffSection restaurantId={restaurantId} branches={branchList} recent={recent} />
          <DevicesSection restaurantId={restaurantId} branches={branchList} recent={recent} />
        </>
      ) : null}
    </>
  )
}
