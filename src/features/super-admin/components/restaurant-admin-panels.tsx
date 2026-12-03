"use client"

import { useState, useTransition } from "react"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { CopyButton } from "@/components/copy-button"
import { describedBy, FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { addOwner, assignPlan, endSubscription, extendTrial } from "../actions"

export function AssignPlanForm({
  restaurantId,
  plans,
}: {
  restaurantId: string
  plans: { id: string; name: string; is_active: boolean }[]
}) {
  const active = plans.filter((p) => p.is_active)
  const [planId, setPlanId] = useState(active[0]?.id ?? "")
  const [status, setStatus] = useState<"active" | "trialing">("active")
  const [pending, startTransition] = useTransition()

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await assignPlan({
        restaurantId,
        planId,
        status,
        endsAt: String(formData.get("endsAt") ?? ""),
        notes: String(formData.get("notes") ?? ""),
      })
      if (result.ok) toast.success(result.message ?? "Saved.")
      else toast.error(result.error)
    })
  }

  if (!active.length) return <p className="text-sm text-muted-foreground">Create an active plan first.</p>
  return (
    <form action={onSubmit} className="grid gap-3 sm:grid-cols-2">
      <FormField id="plan" label="Plan">
        <Select value={planId} onValueChange={setPlanId}>
          <SelectTrigger id="plan" className="h-11 w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            {active.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </FormField>
      <FormField id="sub-status" label="Status">
        <Select value={status} onValueChange={(v) => setStatus(v as "active" | "trialing")}>
          <SelectTrigger id="sub-status" className="h-11 w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="trialing">Trial</SelectItem>
          </SelectContent>
        </Select>
      </FormField>
      <FormField id="endsAt" label="Ends on (optional)">
        <Input id="endsAt" name="endsAt" type="date" className="h-11" />
      </FormField>
      <FormField id="notes" label="Notes (optional)">
        <Input id="notes" name="notes" maxLength={500} className="h-11" placeholder="e.g. paid by bank transfer" />
      </FormField>
      <div className="sm:col-span-2">
        <Button type="submit" className="h-11" disabled={pending}>
          {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
          Assign plan
        </Button>
      </div>
    </form>
  )
}

export function EndSubscriptionButton({ restaurantId, subscriptionId }: { restaurantId: string; subscriptionId: string }) {
  const [pending, startTransition] = useTransition()
  return (
    <Button
      variant="ghost"
      className="h-11 text-destructive"
      disabled={pending}
      onClick={() => {
        if (!window.confirm("Cancel this subscription?")) return
        startTransition(async () => {
          const result = await endSubscription({ restaurantId, subscriptionId, status: "cancelled" })
          if (result.ok) toast.success(result.message ?? "Saved.")
          else toast.error(result.error)
        })
      }}
    >
      Cancel
    </Button>
  )
}

/** Extend an active trial by N days — documented reason required (spec §12). */
export function ExtendTrialForm({ restaurantId }: { restaurantId: string }) {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | undefined>()

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await extendTrial({
        restaurantId,
        days: String(formData.get("days") ?? ""),
        reason: String(formData.get("reason") ?? ""),
      })
      if (result.ok) {
        toast.success(result.message ?? "Trial extended.")
        setError(undefined)
      } else {
        setError(result.fieldErrors?.reason ?? result.error)
        toast.error(result.error)
      }
    })
  }

  return (
    <form action={onSubmit} className="grid gap-3 sm:grid-cols-[6rem_1fr_auto] sm:items-end">
      <FormField id="extend-days" label="Days">
        <Input id="extend-days" name="days" inputMode="numeric" defaultValue="7" className="h-11" />
      </FormField>
      <FormField id="extend-reason" label="Reason (documented)" error={error}>
        <Input
          id="extend-reason"
          name="reason"
          className="h-11"
          placeholder="e.g. awaiting first bank payment"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy("extend-reason", error)}
        />
      </FormField>
      <Button type="submit" variant="outline" className="h-11 bg-white" disabled={pending}>
        {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
        Extend trial
      </Button>
    </form>
  )
}

export function AddOwnerForm({ restaurantId }: { restaurantId: string }) {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | undefined>()
  const [shareLink, setShareLink] = useState<string | null>(null)

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await addOwner({ restaurantId, email: String(formData.get("email") ?? "") })
      if (result.ok) {
        toast.success(result.message ?? "Saved.")
        setError(undefined)
        setShareLink(result.data && !result.data.emailed ? result.data.loginUrl : null)
      } else {
        setError(result.fieldErrors?.email ?? result.error)
        toast.error(result.error)
      }
    })
  }

  return (
    <div className="space-y-3">
      <form action={onSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex-1">
          <FormField id="owner-email" label="Owner email" error={error}>
            <Input
              id="owner-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="off"
              className="h-11"
              aria-invalid={error ? true : undefined}
              aria-describedby={describedBy("owner-email", error)}
            />
          </FormField>
        </div>
        <Button type="submit" variant="outline" className="h-11 bg-white" disabled={pending}>
          {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
          Add owner
        </Button>
      </form>
      {shareLink ? (
        <div className="flex gap-2">
          <Input readOnly value={shareLink} className="h-11" aria-label="Sign-in link" />
          <CopyButton value={shareLink} />
        </div>
      ) : null}
    </div>
  )
}
