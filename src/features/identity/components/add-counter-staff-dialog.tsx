"use client"

import { useState, useTransition } from "react"
import { Loader2Icon, UserPlusIcon } from "lucide-react"
import { toast } from "sonner"
import { describedBy, FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { addCounterStaffAction } from "../actions"
import { PinInput } from "./pin-input"

export function AddCounterStaffDialog({
  restaurantId,
  branches,
}: {
  restaurantId: string
  branches: { id: string; name: string }[]
}) {
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [picked, setPicked] = useState<string[]>([])
  const [name, setName] = useState("")
  const [pin, setPin] = useState("")

  function reset(next: boolean) {
    setOpen(next)
    if (!next) {
      setErrors({})
      setPicked([])
      setName("")
      setPin("")
    }
  }

  // Controlled fields: a refused PIN must not wipe the name.
  function onSubmit() {
    startTransition(async () => {
      const result = await addCounterStaffAction({
        restaurantId,
        name,
        // All ticked is the same as none: every branch.
        branchIds: picked.length === branches.length ? [] : picked,
        pin,
      })
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {})
        toast.error(result.error)
        return
      }
      toast.success(result.message ?? "Added.")
      reset(false)
    })
  }

  return (
    <Dialog open={open} onOpenChange={reset}>
      <DialogTrigger asChild>
        <Button className="h-12 sm:h-11">
          <UserPlusIcon aria-hidden />
          Add counter staff
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add counter staff</DialogTitle>
          <DialogDescription>
            No email needed. They tap their name on a registered device and enter their PIN. Tell them the PIN in person.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            onSubmit()
          }}
        >
          <FormField id="counter-name" label="Name on the tile" error={errors.name}>
            <Input
              id="counter-name"
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="off"
              maxLength={40}
              required
              className="h-12 sm:h-11"
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={describedBy("counter-name", errors.name)}
            />
          </FormField>
          <FormField
            id="counter-pin"
            label="4-digit PIN"
            hint="Not 1234, 0000, 1212 or a year. Each person here needs a different PIN."
            error={errors.pin}
          >
            <PinInput id="counter-pin" value={pin} onChange={setPin} error={errors.pin} hasHint />
          </FormField>
          {branches.length > 1 ? (
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Branches</legend>
              <p className="text-xs text-muted-foreground">Leave everything unticked to allow every branch.</p>
              <ul className="space-y-1">
                {branches.map((b) => {
                  const id = `counter-branch-${b.id}`
                  return (
                    <li key={b.id} className="flex min-h-11 items-center gap-3 rounded-xl px-2 hover:bg-muted">
                      <Checkbox
                        id={id}
                        checked={picked.includes(b.id)}
                        onCheckedChange={(v) =>
                          setPicked((p) => (v === true ? [...new Set([...p, b.id])] : p.filter((x) => x !== b.id)))
                        }
                      />
                      <label htmlFor={id} className="flex-1 cursor-pointer text-sm font-medium">
                        {b.name}
                      </label>
                    </li>
                  )
                })}
              </ul>
            </fieldset>
          ) : null}
          <DialogFooter>
            <Button type="submit" className="h-12 w-full sm:h-11 sm:w-auto" disabled={pending}>
              {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              Add
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
