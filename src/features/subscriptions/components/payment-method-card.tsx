"use client"

import { useRef, useState, useTransition } from "react"
import { Loader2Icon, PlusIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { deletePaymentMethodAction, savePaymentMethodAction } from "../admin-actions"
import type { AdminPaymentMethod } from "../admin-queries"

export function PaymentMethodCard({ method }: { method: AdminPaymentMethod }) {
  const isNew = !method.id
  const [isActive, setIsActive] = useState(method.isActive)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, startTransition] = useTransition()
  const [confirming, setConfirming] = useState(false)
  const prefix = method.id || "new-method"
  const formRef = useRef<HTMLFormElement>(null)

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await savePaymentMethodAction({
        id: method.id,
        name: String(formData.get("name") ?? ""),
        provider: String(formData.get("provider") ?? ""),
        accountHolder: String(formData.get("accountHolder") ?? ""),
        bankName: String(formData.get("bankName") ?? ""),
        accountNumber: String(formData.get("accountNumber") ?? ""),
        iban: String(formData.get("iban") ?? ""),
        walletNumber: String(formData.get("walletNumber") ?? ""),
        instructions: String(formData.get("instructions") ?? ""),
        currency: String(formData.get("currency") ?? "PKR"),
        isActive,
        sortOrder: String(formData.get("sortOrder") ?? "0"),
      })
      setErrors(result.ok ? {} : (result.fieldErrors ?? {}))
      if (result.ok) {
        toast.success(result.message ?? "Saved.")
        if (isNew) formRef.current?.reset()
      } else toast.error(result.error)
    })
  }

  function remove() {
    startTransition(async () => {
      const result = await deletePaymentMethodAction({ id: method.id })
      if (result.ok) toast.success(result.message ?? "Removed.")
      else toast.error(result.error)
    })
  }

  return (
    <Card>
      <CardContent className="pt-6">
        <form ref={formRef} action={onSubmit} className="space-y-4" noValidate>
          <div className="grid gap-3 sm:grid-cols-3">
            <FormField id={`${prefix}-name`} label="Name" error={errors.name}>
              <Input id={`${prefix}-name`} name="name" defaultValue={method.name} placeholder="Bank transfer" className="h-11" />
            </FormField>
            <FormField id={`${prefix}-provider`} label="Provider" error={errors.provider}>
              <Input
                id={`${prefix}-provider`}
                name="provider"
                defaultValue={method.provider ?? ""}
                placeholder="Meezan Bank"
                className="h-11"
              />
            </FormField>
            <FormField id={`${prefix}-holder`} label="Account holder" error={errors.accountHolder}>
              <Input id={`${prefix}-holder`} name="accountHolder" defaultValue={method.accountHolder ?? ""} className="h-11" />
            </FormField>
            <FormField id={`${prefix}-bank`} label="Bank name" error={errors.bankName}>
              <Input id={`${prefix}-bank`} name="bankName" defaultValue={method.bankName ?? ""} className="h-11" />
            </FormField>
            <FormField id={`${prefix}-account`} label="Account number" error={errors.accountNumber}>
              <Input id={`${prefix}-account`} name="accountNumber" defaultValue={method.accountNumber ?? ""} className="h-11" />
            </FormField>
            <FormField id={`${prefix}-iban`} label="IBAN" error={errors.iban}>
              <Input id={`${prefix}-iban`} name="iban" defaultValue={method.iban ?? ""} className="h-11" />
            </FormField>
            <FormField id={`${prefix}-wallet`} label="Wallet number" error={errors.walletNumber}>
              <Input id={`${prefix}-wallet`} name="walletNumber" defaultValue={method.walletNumber ?? ""} className="h-11" />
            </FormField>
            <FormField id={`${prefix}-currency`} label="Currency" error={errors.currency}>
              <Input
                id={`${prefix}-currency`}
                name="currency"
                defaultValue={method.currency}
                maxLength={3}
                className="h-11 uppercase"
              />
            </FormField>
            <FormField id={`${prefix}-order`} label="Display order" error={errors.sortOrder}>
              <Input
                id={`${prefix}-order`}
                name="sortOrder"
                inputMode="numeric"
                defaultValue={String(method.sortOrder)}
                className="h-11"
              />
            </FormField>
          </div>
          <FormField id={`${prefix}-instructions`} label="Payment instructions" error={errors.instructions}>
            <Textarea
              id={`${prefix}-instructions`}
              name="instructions"
              rows={2}
              defaultValue={method.instructions ?? ""}
              className="bg-white"
            />
          </FormField>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <Switch checked={isActive} onCheckedChange={setIsActive} aria-label={`${method.name || "New method"} active`} />
              Active
            </label>
            {!isNew && method.payments > 0 ? (
              <span className="text-xs text-muted-foreground">{method.payments} payment(s) use this method</span>
            ) : null}
            <Button type="submit" className="ml-auto h-11" disabled={pending}>
              {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              {isNew ? <PlusIcon aria-hidden /> : null}
              {isNew ? "Add method" : "Save"}
            </Button>
            {!isNew ? (
              <Button type="button" variant="outline" className="h-11 text-destructive" onClick={() => setConfirming(true)} disabled={pending}>
                <Trash2Icon aria-hidden />
                <span className="sr-only">Remove {method.name}</span>
              </Button>
            ) : null}
          </div>
        </form>
        <ConfirmDialog
          open={confirming}
          onOpenChange={setConfirming}
          title={`Remove "${method.name}"?`}
          description={
            method.payments > 0
              ? `${method.payments} payment(s) use this method, so it can't be removed. Switch it off instead to hide it from owners.`
              : "Owners won't see this account on their billing page any more."
          }
          confirmLabel="Remove method"
          destructive
          onConfirm={remove}
        />
      </CardContent>
    </Card>
  )
}
