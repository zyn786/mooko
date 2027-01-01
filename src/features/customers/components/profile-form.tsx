"use client"

import { useState, useTransition } from "react"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { describedBy, FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { updateCustomerProfileAction } from "../actions"

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
]
const DAYS = Array.from({ length: 31 }, (_, i) => String(i + 1))

export function ProfileForm({
  name: initialName,
  email: initialEmail,
  birthMonth,
  birthDay,
}: {
  name: string | null
  email: string | null
  birthMonth: number | null
  birthDay: number | null
}) {
  const [pending, startTransition] = useTransition()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [name, setName] = useState(initialName ?? "")
  const [email, setEmail] = useState(initialEmail ?? "")
  const [month, setMonth] = useState(birthMonth ? String(birthMonth) : "")
  const [day, setDay] = useState(birthDay ? String(birthDay) : "")

  function onSubmit() {
    startTransition(async () => {
      const result = await updateCustomerProfileAction({
        name,
        email: email.trim(),
        birthMonth: month ? Number(month) : null,
        birthDay: day ? Number(day) : null,
      })
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {})
        toast.error(result.error)
        return
      }
      setErrors({})
      toast.success(result.message ?? "Saved.")
    })
  }

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit()
      }}
    >
      <FormField id="me-name" label="Name" error={errors.name}>
        <Input
          id="me-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
          maxLength={60}
          required
          className="h-12"
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={describedBy("me-name", errors.name)}
        />
      </FormField>
      <FormField id="me-email" label="Email (optional)" error={errors.email}>
        <Input
          id="me-email"
          type="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          maxLength={254}
          className="h-12"
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={describedBy("me-email", errors.email)}
        />
      </FormField>
      <fieldset id="me-birthday" className="space-y-2" aria-describedby={errors.birthday ? "me-birthday-error" : "me-birthday-hint"}>
        <legend className="text-[0.9375rem] font-medium sm:text-sm">Birthday (optional)</legend>
        <div className="grid grid-cols-[5.5rem_1fr] gap-2">
          <Select value={day} onValueChange={setDay}>
            <SelectTrigger aria-label="Day" className="h-12 w-full" aria-invalid={errors.birthday ? true : undefined}>
              <SelectValue placeholder="Day" />
            </SelectTrigger>
            <SelectContent>
              {DAYS.map((d) => (
                <SelectItem key={d} value={d}>
                  {d}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={month} onValueChange={setMonth}>
            <SelectTrigger aria-label="Month" className="h-12 w-full" aria-invalid={errors.birthday ? true : undefined}>
              <SelectValue placeholder="Month" />
            </SelectTrigger>
            <SelectContent>
              {MONTHS.map((m, i) => (
                <SelectItem key={m} value={String(i + 1)}>
                  {m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {errors.birthday ? (
          <p id="me-birthday-error" className="text-[0.875rem] leading-snug text-destructive">
            {errors.birthday}
          </p>
        ) : (
          <p id="me-birthday-hint" className="text-xs text-muted-foreground">
            Day and month only, never the year.
          </p>
        )}
        {month || day ? (
          <Button
            type="button"
            variant="ghost"
            className="h-11 px-2"
            onClick={() => {
              setMonth("")
              setDay("")
            }}
          >
            Clear birthday
          </Button>
        ) : null}
      </fieldset>
      <Button type="submit" className="h-12 w-full sm:w-auto" disabled={pending}>
        {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
        Save
      </Button>
    </form>
  )
}
