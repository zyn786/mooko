"use client"

import { useState, useTransition } from "react"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { describedBy, FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { grantAdmin, revokeAdmin } from "../actions"

export function GrantAdminForm() {
  const [error, setError] = useState<string | undefined>()
  const [pending, startTransition] = useTransition()
  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await grantAdmin({ email: String(formData.get("email") ?? "") })
      if (result.ok) {
        setError(undefined)
        toast.success(result.message ?? "Saved.")
      } else {
        setError(result.fieldErrors?.email ?? result.error)
        toast.error(result.error)
      }
    })
  }
  return (
    <form action={onSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-end">
      <div className="flex-1">
        <FormField id="admin-email" label="Email" error={error}>
          <Input
            id="admin-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="off"
            className="h-11 bg-white"
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy("admin-email", error)}
          />
        </FormField>
      </div>
      <Button type="submit" className="min-h-11" disabled={pending}>
        {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
        Make platform admin
      </Button>
    </form>
  )
}

export function RevokeAdminButton({ userId, email }: { userId: string; email: string }) {
  const [pending, startTransition] = useTransition()
  return (
    <Button
      variant="ghost"
      className="min-h-11 text-destructive"
      disabled={pending}
      onClick={() => {
        if (!window.confirm(`Remove platform admin access for ${email}?`)) return
        startTransition(async () => {
          const result = await revokeAdmin({ userId })
          if (result.ok) toast.success(result.message ?? "Saved.")
          else toast.error(result.error)
        })
      }}
    >
      Remove
    </Button>
  )
}
