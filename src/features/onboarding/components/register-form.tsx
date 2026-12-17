"use client"

import Link from "next/link"
import { useActionState } from "react"
import { Loader2Icon } from "lucide-react"
import { describedBy, FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { FormError } from "@/components/ui/form-error"
import { Input } from "@/components/ui/input"
import { Honeypot } from "@/components/honeypot"
import { Turnstile } from "@/components/turnstile"
import { startRegistration, type RegisterState } from "../actions"

const initial: RegisterState = { error: null }

export function RegisterForm() {
  const [state, action, pending] = useActionState(startRegistration, initial)
  const v = state.values ?? {}
  const e = state.fieldErrors ?? {}

  return (
    // key: React resets forms after an action; re-mount with the echoed values instead.
    <form key={JSON.stringify(v)} action={action} className="space-y-5" noValidate>
      <FormField id="fullName" label="Your name" error={e.fullName}>
        <Input
          id="fullName"
          name="fullName"
          autoComplete="name"
          defaultValue={v.fullName}
          required
          className="h-12 bg-white transition-shadow duration-200 focus-visible:shadow-[0_0_0_4px_rgb(199_243_107/0.4)]"
          aria-invalid={e.fullName ? true : undefined}
          aria-describedby={describedBy("fullName", e.fullName)}
        />
      </FormField>
      <FormField id="email" label="Work email" error={e.email} hint="We'll email you a one-time code. No password needed.">
        <Input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          defaultValue={v.email}
          required
          placeholder="you@restaurant.com"
          className="h-12 bg-white transition-shadow duration-200 focus-visible:shadow-[0_0_0_4px_rgb(199_243_107/0.4)]"
          aria-invalid={e.email ? true : undefined}
          aria-describedby={describedBy("email", e.email)}
        />
      </FormField>

      {/* Honeypot — hidden from people and assistive tech. */}
      <Honeypot />

      <div>
        {/* The whole row is the checkbox's 44px tap area (an <input> can't carry hit-target's ::after). */}
        <label className="flex min-h-11 cursor-pointer items-center gap-3 py-1 text-sm">
          <input
            type="checkbox"
            name="terms"
            required
            className="size-5 shrink-0 cursor-pointer accent-brand-black"
            aria-invalid={e.terms ? true : undefined}
            aria-describedby={e.terms ? "terms-error" : undefined}
          />
          <span>
            I agree to the{" "}
            <Link href="/terms" className="relative hit-target font-medium underline underline-offset-4" target="_blank">
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="relative hit-target font-medium underline underline-offset-4" target="_blank">
              Privacy Policy
            </Link>
            .
          </span>
        </label>
        {e.terms ? (
          <p id="terms-error" className="mt-1 text-sm text-destructive">
            {e.terms}
          </p>
        ) : null}
      </div>

      <Turnstile />
      <FormError message={state.error && !Object.keys(e).length ? state.error : null} />
      <Button
        type="submit"
        size="lg"
        className="h-12 w-full text-base transition-transform duration-300"
        disabled={pending}
      >
        {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
        {pending ? "Sending code…" : "Continue"}
      </Button>
    </form>
  )
}
