"use client"

import { useState, useTransition } from "react"
import { Loader2Icon, LockIcon, MailIcon } from "lucide-react"
import { toast } from "sonner"
import { describedBy, FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { saveAccount } from "../actions"

export function AccountForm({ email, fullName, phone }: { email: string; fullName: string; phone: string }) {
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, startTransition] = useTransition()

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await saveAccount({
        fullName: String(formData.get("fullName") ?? ""),
        phone: String(formData.get("phone") ?? ""),
      })
      setErrors(result.ok ? {} : (result.fieldErrors ?? {}))
      if (result.ok) toast.success(result.message ?? "Saved.")
      else toast.error(result.error)
    })
  }

  const initials =
    fullName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("") ||
    (email[0]?.toUpperCase() ?? "?")

  return (
    <Card className="rise [--i:1]">
      <CardContent>
        <div className="flex items-center gap-4 border-b pb-5">
          <span
            aria-hidden
            className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand-black font-heading text-lg font-extrabold text-brand-lime"
          >
            {initials}
          </span>
          <div className="min-w-0">
            <p className="truncate font-heading text-lg font-bold">{fullName || "Your account"}</p>
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <MailIcon className="size-3.5 shrink-0" aria-hidden />
              <span className="break-all">{email}</span>
            </p>
          </div>
        </div>
        <form action={onSubmit} className="mt-5 space-y-5" noValidate>
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField id="fullName" label="Your name" error={errors.fullName}>
              <Input
                id="fullName"
                name="fullName"
                defaultValue={fullName}
                autoComplete="name"
                required
                className="h-11 bg-white"
                aria-invalid={errors.fullName ? true : undefined}
                aria-describedby={describedBy("fullName", errors.fullName)}
              />
            </FormField>
            <FormField id="phone" label="Phone (optional)" error={errors.phone}>
              <Input
                id="phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                defaultValue={phone}
                placeholder="0300 1234567"
                className="h-11 bg-white"
                aria-invalid={errors.phone ? true : undefined}
                aria-describedby={describedBy("phone", errors.phone)}
              />
            </FormField>
          </div>
          <FormField id="email" label="Email" hint="You sign in with this address. Contact support to change it.">
            <p id="email" className="flex min-h-11 items-center justify-between gap-3 rounded-xl bg-muted/60 px-3 break-all">
              {email}
              <LockIcon className="size-4 shrink-0 text-muted-foreground" aria-label="Locked" />
            </p>
          </FormField>
          <Button type="submit" className="min-h-11 w-full sm:w-auto" disabled={pending}>
            {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            Save account
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
