import Link from "next/link"
import { MonitorSmartphoneIcon, UsersIcon } from "lucide-react"
import { EmptyState } from "@/components/dashboard/page-states"
import { listCounterStaff } from "@/lib/engines/identity"
import { AddCounterStaffDialog } from "./add-counter-staff-dialog"
import { CounterStaffList } from "./counter-staff-list"

/**
 * Team & devices page (V2_IDENTITY): staff who sign in at the counter with a name tile and a PIN.
 * `recent` is the page's one emailed-code check, shared with Devices.
 */
export async function CounterStaffSection({
  restaurantId,
  branches,
  recent,
}: {
  restaurantId: string
  branches: { id: string; name: string }[]
  recent: boolean
}) {
  const staff = await listCounterStaff(restaurantId)

  return (
    <section aria-labelledby="counter-staff" className="mt-10 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h2 id="counter-staff" className="font-heading text-lg font-semibold tracking-tight">
            Counter staff
          </h2>
          <p className="text-sm text-muted-foreground">
            No email: they tap their name and enter a PIN on a{" "}
            <Link href="#devices" className="font-medium text-foreground underline underline-offset-4">
              registered device
            </Link>
            .
          </p>
        </div>
        {recent ? <AddCounterStaffDialog restaurantId={restaurantId} branches={branches} /> : null}
      </div>
      {staff.length ? (
        <CounterStaffList staff={staff} branchCount={branches.length} canChangePins={recent} />
      ) : (
        <EmptyState
          icon={<UsersIcon className="size-5" aria-hidden />}
          title="No counter staff yet"
          body="Add the people who work the counter, then register the counter tablet or phone under Devices below."
        />
      )}
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <MonitorSmartphoneIcon className="size-4 shrink-0" aria-hidden />
        Five wrong PINs lock a person for 15 minutes. You can unlock them here.
      </p>
    </section>
  )
}
