"use client"

import { useTransition } from "react"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { revokeDeviceAction } from "../actions"

export type DeviceRow = {
  id: string
  label: string
  branchName: string | null
  lastSeenAt: string | null
  createdAt: string
  isThisDevice: boolean
}

const dateTimeFmt = new Intl.DateTimeFormat("en-PK", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Karachi",
})

export function DeviceList({ devices, showBranch }: { devices: DeviceRow[]; showBranch: boolean }) {
  const [pending, startTransition] = useTransition()

  function revoke(id: string) {
    startTransition(async () => {
      const result = await revokeDeviceAction({ deviceId: id })
      if (result.ok) toast.success(result.message ?? "Removed.")
      else toast.error(result.error)
    })
  }

  return (
    <ul className="divide-y overflow-hidden rounded-2xl border bg-white">
      {devices.map((d) => (
        <li key={d.id} className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="min-w-0">
            <p className="font-semibold break-words">
              {d.label}
              {d.isThisDevice ? <span className="font-normal text-muted-foreground"> (this device)</span> : null}
            </p>
            <p className="text-sm text-muted-foreground">
              {showBranch && d.branchName ? `${d.branchName} · ` : ""}
              {d.lastSeenAt ? `Last used ${dateTimeFmt.format(new Date(d.lastSeenAt))}` : "Not used yet"}
            </p>
          </div>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" className="h-11 self-start text-destructive sm:self-auto" disabled={pending}>
                Remove
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Remove {d.label}?</AlertDialogTitle>
                <AlertDialogDescription>
                  Anyone signed in on it is signed out now, and staff can no longer sign in there. Do this straight away if
                  a device is lost.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => revoke(d.id)}>Remove</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </li>
      ))}
    </ul>
  )
}
