import Link from "next/link"
import { ChevronRightIcon, MonitorSmartphoneIcon } from "lucide-react"
import { EmptyState } from "@/components/dashboard/page-states"
import { getCounterDevice, listDevices } from "@/lib/engines/identity"
import { DeviceList } from "./device-list"
import { RegisterDeviceForm } from "./register-device-form"

/**
 * Team & devices page (V2_IDENTITY): counter tablets and phones where staff sign in with a name
 * and PIN. Was Settings → Devices (UX audit Step 12). `recent` is the page's one emailed-code
 * check, shared with Counter staff: without it, this device can't be registered here.
 */
export async function DevicesSection({
  restaurantId,
  branches,
  recent,
}: {
  restaurantId: string
  branches: { id: string; name: string }[]
  recent: boolean
}) {
  const [devices, current] = await Promise.all([listDevices(restaurantId), getCounterDevice()])
  const branchName = new Map(branches.map((b) => [b.id, b.name]))
  const thisDevice = devices.find((d) => d.isThisDevice) ?? null
  const elsewhere = current && current.restaurantId !== restaurantId ? current.restaurantName : null

  return (
    <section id="devices" aria-labelledby="devices-title" className="mt-10 max-w-2xl scroll-mt-20 space-y-4">
      <div>
        <h2 id="devices-title" className="font-heading text-lg font-semibold tracking-tight">
          Devices
        </h2>
        <p className="text-sm text-muted-foreground">Counter tablets and phones where staff sign in with their name and PIN.</p>
      </div>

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
        <RegisterDeviceForm restaurantId={restaurantId} branches={branches} replaces={elsewhere} />
      ) : null}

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
          body="Open this page on the counter tablet or phone and register it here."
        />
      )}
    </section>
  )
}
