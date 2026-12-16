"use client"

import { useState, useTransition } from "react"
import { KeyRoundIcon, Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { FormField } from "@/components/form-field"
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
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { branchSummary } from "@/features/team/components/branches-dialog"
import { removeCounterStaffAction, setCounterPinAction, unlockCounterStaffAction } from "../actions"
import { PinInput } from "./pin-input"

export type CounterStaffRow = {
  memberId: string
  name: string
  branchIds: string[]
  lockedUntil: string | null
  onShiftDevice: string | null
}

const timeFmt = new Intl.DateTimeFormat("en-PK", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Karachi" })

export function CounterStaffList({
  staff,
  branchCount,
  canChangePins,
}: {
  staff: CounterStaffRow[]
  branchCount: number
  /** False until the owner/manager confirms a recent sign-in. */
  canChangePins: boolean
}) {
  const [pending, startTransition] = useTransition()

  function run(action: () => Promise<{ ok: boolean; error?: string; message?: string }>) {
    startTransition(async () => {
      const result = await action()
      if (result.ok) toast.success(result.message ?? "Saved.")
      else toast.error(result.error ?? "Something went wrong.")
    })
  }

  return (
    <ul className="divide-y overflow-hidden rounded-2xl border bg-white">
      {staff.map((s) => (
        <li key={s.memberId} className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="min-w-0">
            <p className="font-semibold break-words">{s.name}</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {s.onShiftDevice ? (
                <Badge variant="secondary">On shift · {s.onShiftDevice}</Badge>
              ) : null}
              {s.lockedUntil ? (
                <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-900">
                  Locked until {timeFmt.format(new Date(s.lockedUntil))}
                </Badge>
              ) : null}
              {branchCount > 1 ? <Badge variant="outline">{branchSummary(s.branchIds, branchCount)}</Badge> : null}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {s.lockedUntil ? (
              <Button
                variant="outline"
                className="h-11 bg-white"
                disabled={pending}
                onClick={() => run(() => unlockCounterStaffAction({ memberId: s.memberId }))}
              >
                Unlock
              </Button>
            ) : null}
            {canChangePins ? <ChangePinDialog memberId={s.memberId} name={s.name} /> : null}
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" className="h-11 text-destructive" disabled={pending}>
                  Remove
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Remove {s.name}?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Their tile disappears from every counter device and any open shift ends now. To bring them back, add
                    them again.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={() => run(() => removeCounterStaffAction({ memberId: s.memberId }))}>
                    Remove
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </li>
      ))}
    </ul>
  )
}

function ChangePinDialog({ memberId, name }: { memberId: string; name: string }) {
  const [open, setOpen] = useState(false)
  const [pin, setPin] = useState("")
  const [error, setError] = useState<string | undefined>()
  const [pending, startTransition] = useTransition()

  function reset(next: boolean) {
    setOpen(next)
    if (!next) {
      setPin("")
      setError(undefined)
    }
  }

  function save() {
    startTransition(async () => {
      const result = await setCounterPinAction({ memberId, pin })
      if (result.ok) {
        toast.success(result.message ?? "Saved.")
        reset(false)
      } else {
        setError(result.fieldErrors?.pin)
        toast.error(result.error)
      }
    })
  }

  const id = `pin-${memberId}`
  return (
    <Dialog open={open} onOpenChange={reset}>
      <DialogTrigger asChild>
        <Button variant="outline" className="h-11 bg-white">
          <KeyRoundIcon aria-hidden /> Change PIN
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New PIN for {name}</DialogTitle>
          <DialogDescription>Their current shift ends and the old PIN stops working.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
        >
          <FormField id={id} label="4-digit PIN" error={error}>
            <PinInput id={id} value={pin} onChange={setPin} error={error} />
          </FormField>
          <DialogFooter>
            <Button type="submit" className="h-12 w-full sm:h-11 sm:w-auto" disabled={pending || pin.length !== 4}>
              {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              Save PIN
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
