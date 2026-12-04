"use client"

import { useState, useTransition, type ReactNode } from "react"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { describedBy, FormField } from "@/components/form-field"
import { useRequestId } from "@/lib/use-request-id"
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
import { Input } from "@/components/ui/input"
import { saveBranch } from "@/features/restaurants/actions"
import type { Branch } from "../queries"

export function BranchDialog({ restaurantId, branch, trigger }: { restaurantId: string; branch?: Branch; trigger: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const request = useRequestId()
  const [errors, setErrors] = useState<Record<string, string>>({})

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await saveBranch({
        restaurantId,
        requestId: request.current(),
        branchId: branch?.id,
        name: String(formData.get("name") ?? ""),
        address: String(formData.get("address") ?? ""),
        city: String(formData.get("city") ?? ""),
        phone: String(formData.get("phone") ?? ""),
      })
      if (result.ok) {
        request.next()
        toast.success(result.message ?? "Saved.")
        setErrors({})
        setOpen(false)
      } else {
        setErrors(result.fieldErrors ?? {})
        toast.error(result.error)
      }
    })
  }

  const field = (name: string, label: string, props: React.ComponentProps<typeof Input> = {}) => (
    <FormField id={`branch-${name}`} label={label} error={errors[name]}>
      <Input
        id={`branch-${name}`}
        name={name}
        className="h-11"
        aria-invalid={errors[name] ? true : undefined}
        aria-describedby={describedBy(`branch-${name}`, errors[name])}
        {...props}
      />
    </FormField>
  )

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{branch ? "Edit branch" : "Add branch"}</DialogTitle>
          <DialogDescription>Address and contact details for this location.</DialogDescription>
        </DialogHeader>
        <form action={onSubmit} className="space-y-4" noValidate>
          {field("name", "Branch name", { defaultValue: branch?.name, required: true, placeholder: "DHA Phase 6" })}
          {field("address", "Address", { defaultValue: branch?.address ?? "", autoComplete: "street-address" })}
          {field("city", "City", { defaultValue: branch?.city ?? "", autoComplete: "address-level2" })}
          {field("phone", "Phone", {
            defaultValue: branch?.phone ?? "",
            type: "tel",
            inputMode: "tel",
            placeholder: "0300 1234567",
          })}
          <DialogFooter>
            <Button type="submit" className="min-h-11 w-full sm:w-auto" disabled={pending}>
              {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              {branch ? "Save branch" : "Add branch"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
