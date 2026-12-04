"use client"

import { useActionState, useEffect, useRef } from "react"
import { Loader2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SwapLabel } from "@/components/ui/swap-label"
import { FormError } from "@/components/ui/form-error"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { requestLoginCode, type FormState } from "../actions"

const initialState: FormState = { error: null }

/**
 * Rendered in the static shell (not inside a Suspense fallback) so typed input is
 * never lost to a streaming swap. `?next=` is read from the URL after hydration;
 * the server re-validates it with safeNextPath.
 */
export function LoginForm() {
  const [state, formAction, pending] = useActionState(requestLoginCode, initialState)
  const nextRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const next = new URLSearchParams(window.location.search).get("next")
    if (next && nextRef.current) nextRef.current.value = next
  }, [])

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <input ref={nextRef} type="hidden" name="next" defaultValue="" />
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
          className="h-12 bg-white transition-shadow duration-200 focus-visible:shadow-[0_0_0_4px_rgb(199_243_107/0.4)]"
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "login-error" : undefined}
        />
      </div>
      <FormError id="login-error" message={state.error} />
      <Button
        type="submit"
        size="lg"
        className="min-h-12 w-full text-base transition-transform duration-300 hover:-translate-y-0.5"
        disabled={pending}
      >
        <SwapLabel
          swapped={pending}
          base="Continue with email"
          alt={
            <>
              <Loader2Icon className="animate-spin" aria-hidden />
              Sending code…
            </>
          }
        />
      </Button>
    </form>
  )
}
