"use client"

import { useState, useTransition } from "react"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { CopyButton } from "@/components/copy-button"
import { describedBy, FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { addOwner, endSubscription, extendTrial, setSubscription } from "../actions"

type LimitKey = "branches" | "menu_items" | "team_members" | "access_points"
const LIMIT_FIELDS: { key: LimitKey; label: string }[] = [
  { key: "branches", label: "Branches" },
  { key: "menu_items", label: "Menu items" },
  { key: "team_members", label: "Team members" },
  { key: "access_points", label: "QR / NFC codes" },
]
const STATUS_OPTIONS = [
  { value: "trialing", label: "Trial", hint: "Live until the trial end date." },
  { value: "active", label: "Active", hint: "Live until the renewal date, then 7 days' grace. Leave the date empty for no end." },
  { value: "past_due", label: "Past due", hint: "Live for 7 days after the due date, then 'temporarily unavailable'." },
  { value: "suspended", label: "Suspended", hint: "Offline now. Guests see 'temporarily unavailable'." },
] as const
type SubStatus = (typeof STATUS_OPTIONS)[number]["value"]

/** Super Admin: set plan, status, renewal date and custom limits for this restaurant (manual billing). */
export function SubscriptionControl({
  restaurantId,
  plans,
  current,
}: {
  restaurantId: string
  plans: { id: string; name: string; is_active: boolean; limits: unknown }[]
  current: {
    planId: string | null
    status: string
    renewsOn: string | null
    customLimits: Partial<Record<LimitKey, number | null>> | null
  } | null
}) {
  const choosable = plans.filter((p) => p.is_active || p.id === current?.planId)
  const initialStatus = (STATUS_OPTIONS.some((s) => s.value === current?.status) ? current!.status : "active") as SubStatus
  const [planId, setPlanId] = useState(current?.planId ?? choosable[0]?.id ?? "")
  const [status, setStatus] = useState<SubStatus>(initialStatus)
  const [useCustom, setUseCustom] = useState(Boolean(current?.customLimits && Object.keys(current.customLimits).length))
  const [errors, setErrors] = useState<Record<string, string | undefined>>({})
  const [pending, startTransition] = useTransition()
  const planLimits = (choosable.find((p) => p.id === planId)?.limits ?? {}) as Partial<Record<LimitKey, number>>
  const hint = STATUS_OPTIONS.find((s) => s.value === status)?.hint

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await setSubscription({
        restaurantId,
        planId,
        status,
        renewsOn: String(formData.get("renewsOn") ?? ""),
        useCustomLimits: useCustom,
        limits: Object.fromEntries(LIMIT_FIELDS.map((f) => [f.key, String(formData.get(`limit-${f.key}`) ?? "")])),
        note: String(formData.get("note") ?? ""),
      })
      setErrors(result.ok ? {} : (result.fieldErrors ?? {}))
      if (result.ok) toast.success(result.message ?? "Saved.")
      else toast.error(result.error)
    })
  }

  if (!choosable.length) return <p className="text-sm text-muted-foreground">Create an active plan first.</p>
  return (
    <form action={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
      <FormField id="sub-plan" label="Plan" error={errors.planId}>
        <Select value={planId} onValueChange={setPlanId}>
          <SelectTrigger id="sub-plan" className="h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {choosable.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
                {p.is_active ? "" : " (inactive)"}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormField>
      <FormField id="sub-status" label="Status">
        <Select value={status} onValueChange={(v) => setStatus(v as SubStatus)}>
          <SelectTrigger id="sub-status" className="h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormField>
      <p className="-mt-2 text-xs text-muted-foreground sm:col-span-2">{hint}</p>
      <FormField
        id="renewsOn"
        label={status === "trialing" ? "Trial ends on" : status === "past_due" ? "Payment was due on" : "Renews on"}
        error={errors.renewsOn}
      >
        <Input
          id="renewsOn"
          name="renewsOn"
          type="date"
          className="h-11"
          defaultValue={current?.renewsOn ?? ""}
          disabled={status === "suspended"}
          aria-describedby={describedBy("renewsOn", errors.renewsOn)}
        />
      </FormField>
      <FormField id="sub-note" label="Note (optional)" error={errors.note}>
        <Input
          id="sub-note"
          name="note"
          maxLength={500}
          className="h-11"
          placeholder="e.g. invoice #104, paid by bank transfer"
        />
      </FormField>

      <fieldset className="rounded-xl border p-4 sm:col-span-2">
        <legend className="px-1 text-sm font-semibold">Limits</legend>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
          <input
            type="checkbox"
            className="size-5 accent-[#111111]"
            checked={useCustom}
            onChange={(e) => setUseCustom(e.target.checked)}
          />
          Custom limits for this restaurant (Chain or a special deal)
        </label>
        {useCustom ? (
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {LIMIT_FIELDS.map((f) => (
              <FormField key={f.key} id={`limit-${f.key}`} label={f.label} error={errors[`limits.${f.key}`]}>
                <Input
                  id={`limit-${f.key}`}
                  name={`limit-${f.key}`}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  className="h-11"
                  defaultValue={current?.customLimits?.[f.key] ?? ""}
                  placeholder={planLimits[f.key] !== undefined ? String(planLimits[f.key]) : "∞"}
                />
              </FormField>
            ))}
            <p className="col-span-full text-xs text-muted-foreground">Empty fields use the plan&apos;s limit (shown greyed).</p>
          </div>
        ) : (
          <p className="mt-1 text-xs text-muted-foreground">Using the plan&apos;s limits.</p>
        )}
      </fieldset>

      <div className="sm:col-span-2">
        <Button type="submit" className="h-11" disabled={pending}>
          {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
          Save subscription
        </Button>
      </div>
    </form>
  )
}
export function EndSubscriptionButton({ restaurantId, subscriptionId }: { restaurantId: string; subscriptionId: string }) {
  const [pending, startTransition] = useTransition()
  const [confirming, setConfirming] = useState(false)
  return (
    <>
      <Button variant="ghost" className="h-11 text-destructive" disabled={pending} onClick={() => setConfirming(true)}>
        Cancel
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Cancel this subscription?"
        description="The restaurant has no active plan from now on, so its public page pauses until a plan is set again."
        confirmLabel="Cancel subscription"
        cancelLabel="Keep it"
        destructive
        onConfirm={() =>
          startTransition(async () => {
            const result = await endSubscription({ restaurantId, subscriptionId, status: "cancelled" })
            if (result.ok) toast.success(result.message ?? "Saved.")
            else toast.error(result.error)
          })
        }
      />
    </>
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
