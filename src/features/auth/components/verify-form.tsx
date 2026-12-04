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
          placeholder="123456"
          className="h-14 bg-white text-center font-heading text-2xl tracking-[0.4em]"
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "verify-error" : undefined}
        />
      </div>
      <FormError id="verify-error" message={state.error} />
      <Button type="submit" size="lg" className="min-h-12 w-full text-base" disabled={pending}>
        {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
        {pending ? "Checking…" : "Sign in"}
      </Button>
    </form>
  )
}
