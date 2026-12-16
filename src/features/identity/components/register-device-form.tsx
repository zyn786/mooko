"use client"

import { useState, useTransition } from "react"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { describedBy, FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { registerDeviceAction } from "../actions"

/** Registers the browser it runs in. Shown on the counter tablet/phone itself. */
export function RegisterDeviceForm({
  restaurantId,
  branches,
  replaces,
}: {
  restaurantId: string
  branches: { id: string; name: string }[]
  /** Restaurant this browser is currently registered for, if another one. */
  replaces: string | null
}) {
  const [pending, startTransition] = useTransition()
  const [branchId, setBranchId] = useState(branches[0]?.id ?? "")
  const [label, setLabel] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})

  function onSubmit() {
    startTransition(async () => {
      const result = await registerDeviceAction({ restaurantId, branchId, label })
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {})
        toast.error(result.error)
        return
      }
      setErrors({})
      toast.success(result.message ?? "Registered.")
    })
  }

  return (
    <form
      className="space-y-4 rounded-2xl border bg-white p-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit()
      }}
    >
      <div>
        <p className="font-semibold">Register this device</p>
        <p className="text-sm text-muted-foreground">
          Do this on the counter tablet or phone itself, signed in as you. Then sign out: the device stays registered and
          staff sign in at <span className="font-mono">/staff</span>.
        </p>
        {replaces ? (
          <p className="mt-2 text-sm text-amber-900">
            This browser is registered for {replaces}. Registering it here replaces that.
          </p>
        ) : null}
      </div>
      <FormField id="device-label" label="Device name" hint="For example: Front counter tablet" error={errors.label}>
        <Input
          id="device-label"
          name="label"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          autoComplete="off"
          maxLength={40}
          required
          className="h-12 sm:h-11"
          aria-invalid={errors.label ? true : undefined}
          aria-describedby={describedBy("device-label", errors.label, true)}
        />
      </FormField>
      {branches.length > 1 ? (
        <FormField id="device-branch" label="Branch" error={errors.branch ?? errors.branchId}>
          <Select value={branchId} onValueChange={setBranchId}>
            <SelectTrigger id="device-branch" className="h-12 w-full sm:h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {branches.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      ) : null}
      <Button type="submit" className="h-12 w-full sm:h-11 sm:w-auto" disabled={pending || !branchId}>
        {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
        Register this device
      </Button>
    </form>
  )
}
