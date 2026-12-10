"use client"

import { useActionState } from "react"
import { Loader2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { FormError } from "@/components/ui/form-error"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { verifyLoginCode, type FormState } from "../actions"

const initialState: FormState = { error: null }

export function VerifyForm() {
  const [state, formAction, pending] = useActionState(verifyLoginCode, initialState)

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <div className="space-y-2">
        <Label htmlFor="code">Sign-in code</Label>
        <Input
          id="code"
          name="code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={10}
          required
          autoFocus
          placeholder="000000"
          className="h-16 rounded-2xl bg-white indent-[0.45em] text-center font-heading text-[28px] tracking-[0.45em] tabular-nums placeholder:text-black/15"
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "verify-error" : undefined}
        />
      </div>
      <FormError id="verify-error" message={state.error} />
      <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={pending}>
        {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
        {pending ? "Checking…" : "Sign in"}
      </Button>
    </form>
  )
}
