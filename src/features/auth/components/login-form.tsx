"use client"

import { useActionState } from "react"
import { Loader2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { FormError } from "@/components/ui/form-error"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { requestLoginCode, type FormState } from "../actions"

const initialState: FormState = { error: null }

export function LoginForm({ next }: { next?: string }) {
  const [state, formAction, pending] = useActionState(requestLoginCode, initialState)

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {next ? <input type="hidden" name="next" value={next} /> : null}
      <div className="space-y-2">
        <Label htmlFor="email">Work email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          placeholder="you@restaurant.com"
          className="h-12 bg-white"
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "login-error" : undefined}
        />
      </div>
      <FormError id="login-error" message={state.error} />
      <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={pending}>
        {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
        {pending ? "Sending code…" : "Email me a sign-in code"}
      </Button>
    </form>
  )
}
