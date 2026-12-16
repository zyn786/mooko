import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { ChevronRightIcon, MonitorSmartphoneIcon } from "lucide-react"
import { EmptyState, ForbiddenState, NoRestaurantState, PageHeader } from "@/components/dashboard/page-states"
import { TeamListSkeleton } from "@/components/dashboard/page-skeletons"
import { SettingsBack } from "@/components/dashboard/settings-back"
import { getBranches } from "@/features/branches/queries"
import { DeviceList } from "@/features/identity/components/device-list"
import { RecentAuthNotice } from "@/features/identity/components/recent-auth-notice"
import { RegisterDeviceForm } from "@/features/identity/components/register-device-form"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { getCounterDevice, hasRecentAuth, isIdentityEnabled, listDevices } from "@/lib/engines/identity"

export const metadata: Metadata = { title: "Devices" }

export default function DevicesPage() {
  if (!isIdentityEnabled()) notFound()
  return (
    <>
      <SettingsBack />
      <PageHeader
        title="Devices"
        description="Counter tablets and phones where staff sign in with their name and PIN."
      />
      <Suspense fallback={<TeamListSkeleton />}>
        <Content />
      </Suspense>
    </>
  )
}

async function Content() {
  const access = await getRestaurantAccess()
  if (access.kind === "no-restaurant") return <NoRestaurantState isAdmin={access.ctx.isAdmin} />
  if (access.kind === "forbidden") return <ForbiddenState />
  const restaurantId = access.active.restaurant.id

  const [devices, branches, recent, current] = await Promise.all([
    listDevices(restaurantId),
    getBranches(restaurantId),
    hasRecentAuth(),
    getCounterDevice(),
  ])
  const branchName = new Map(branches.map((b) => [b.id, b.name]))
  const thisDevice = devices.find((d) => d.isThisDevice) ?? null
  const elsewhere = current && current.restaurantId !== restaurantId ? current.restaurantName : null

  return (
    <div className="max-w-2xl space-y-8">
      <section aria-label="This device" className="space-y-3">
        {thisDevice ? (
          <Link
            href="/staff"
            className="pressable flex min-h-14 items-center gap-3 rounded-2xl border bg-white px-4 py-3 hover:bg-muted/50"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-lime text-brand-black">
              <MonitorSmartphoneIcon className="size-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">This device is registered as {thisDevice.label}</span>
              <span className="block text-sm text-muted-foreground">Open the staff sign-in screen</span>
            </span>
            <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
        ) : recent ? (
          <RegisterDeviceForm
            restaurantId={restaurantId}
            branches={branches.map((b) => ({ id: b.id, name: b.name }))}
            replaces={elsewhere}
          />
        ) : (
          <RecentAuthNotice next="/dashboard/settings/devices" what="register this device" />
        )}
      </section>

      <section aria-labelledby="devices-list" className="space-y-3">
        <h2 id="devices-list" className="px-1 text-[0.8125rem] font-semibold text-muted-foreground sm:text-sm">
          Registered devices
        </h2>
        {devices.length ? (
          <DeviceList
            showBranch={branches.length > 1}
            devices={devices.map((d) => ({
              id: d.id,
              label: d.label,
              branchName: branchName.get(d.branchId) ?? null,
              lastSeenAt: d.lastSeenAt,
              createdAt: d.createdAt,
              isThisDevice: d.isThisDevice,
            }))}
          />
        ) : (
          <EmptyState
            icon={<MonitorSmartphoneIcon className="size-5" aria-hidden />}
            title="No devices yet"
            body="Open this page on the counter tablet or phone and register it there."
          />
        )}
      </section>
    </div>
  )
}
