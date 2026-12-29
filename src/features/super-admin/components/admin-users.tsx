"use client"

import { useState, useTransition } from "react"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { describedBy, FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { grantAdmin, revokeAdmin } from "../actions"

export function GrantAdminForm() {
  const [error, setError] = useState<string | undefined>()
  const [pending, startTransition] = useTransition()
  // The typed email, waiting for confirmation: admin access reaches every restaurant's data.
  const [confirmEmail, setConfirmEmail] = useState<string | null>(null)

  function grant(email: string) {
    startTransition(async () => {
      const result = await grantAdmin({ email })
      if (result.ok) {
        setError(undefined)
        toast.success(result.message ?? "Saved.")
      } else {
        setError(result.fieldErrors?.email ?? result.error)
        toast.error(result.error)
      }
    })
  }

  function onSubmit(formData: FormData) {
    const email = String(formData.get("email") ?? "").trim()
    // Nothing to confirm for an empty field: the server's message explains what's missing.
    if (!email) return grant(email)
    setConfirmEmail(email)
  }

  return (
    <>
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
        <Button type="submit" className="h-11" disabled={pending}>
          {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
          Make platform admin
        </Button>
      </form>
      <ConfirmDialog
        open={confirmEmail !== null}
        onOpenChange={(open) => !open && setConfirmEmail(null)}
        title={`Make ${confirmEmail ?? ""} a platform admin?`}
        description="They can open every restaurant, its billing and the audit log once they add an authenticator."
        confirmLabel="Make platform admin"
        onConfirm={() => confirmEmail && grant(confirmEmail)}
      />
    </>
  )
}

export function RevokeAdminButton({ userId, email }: { userId: string; email: string }) {
  const [pending, startTransition] = useTransition()
  const [confirming, setConfirming] = useState(false)
  return (
    <>
      <Button variant="ghost" className="h-11 text-destructive" disabled={pending} onClick={() => setConfirming(true)}>
        Remove
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Remove admin access for ${email}?`}
        description="They lose the Super Admin area at once. Their own restaurants are not affected."
        confirmLabel="Remove access"
        destructive
        onConfirm={() =>
          startTransition(async () => {
            const result = await revokeAdmin({ userId })
            if (result.ok) toast.success(result.message ?? "Saved.")
            else toast.error(result.error)
          })
        }
      />
    </>
  )
}
