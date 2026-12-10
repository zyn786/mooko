"use client"

import { useActionState } from "react"
import { CheckIcon, Loader2Icon } from "lucide-react"
import { describedBy, FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { FormError } from "@/components/ui/form-error"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Honeypot } from "@/components/honeypot"
import { Turnstile } from "@/components/turnstile"
import { sendContactRequest, type ContactState } from "./contact"

const initial: ContactState = { status: "idle" }

export function ContactForm() {
  const [state, action, pending] = useActionState(sendContactRequest, initial)
  const v = state.values ?? {}
  const e = state.fieldErrors ?? {}

  if (state.status === "sent") {
    return (
      <div role="status" className="flex flex-col items-start py-4">
        <span className="grid size-11 place-items-center rounded-2xl bg-brand-black text-brand-lime">
          <CheckIcon className="size-5" aria-hidden />
        </span>
        <p className="mt-4 font-heading text-xl font-extrabold text-balance">Thanks, we got your message.</p>
        <p className="mt-2 max-w-xs text-pretty text-muted-foreground">
          We&apos;ll reply by email as soon as we can. Keep an eye on your inbox, and your spam folder just in case.
        </p>
      </div>
    )
  }

  const field = (id: string, label: string, props: React.ComponentProps<typeof Input> = {}) => (
    <FormField id={id} label={label} error={e[id]}>
      <Input
        id={id}
        name={id}
        defaultValue={v[id]}
        className="h-12 bg-white transition-shadow duration-200 focus-visible:shadow-[0_0_0_4px_rgb(199_243_107/0.4)]"
        aria-invalid={e[id] ? true : undefined}
        aria-describedby={describedBy(id, e[id])}
        {...props}
      />
    </FormField>
  )

  return (
    <form
      key={JSON.stringify(v)}
      action={action}
      noValidate
      className="space-y-4"
    >
      {/* Four fields (owner brief 2026-12-10). Phone and city stay optional on the server. */}
      {field("name", "Your name", { autoComplete: "name" })}
      {field("email", "Email", { type: "email", inputMode: "email", autoComplete: "email", autoCapitalize: "none" })}
      {field("restaurantName", "Restaurant (optional)", { autoComplete: "organization" })}
      <FormField id="message" label="How can we help?" error={e.message}>
        <Textarea
          id="message"
          name="message"
          rows={4}
          maxLength={2000}
          defaultValue={v.message}
          placeholder="Tell us a little about your restaurant or question."
          className="min-h-28 bg-white transition-shadow duration-200 focus-visible:shadow-[0_0_0_4px_rgb(199_243_107/0.4)]"
          aria-invalid={e.message ? true : undefined}
          aria-describedby={describedBy("message", e.message)}
        />
      </FormField>
      {/* Honeypot — hidden from people and assistive tech. */}
      <Honeypot />

      <Turnstile />
      <FormError message={state.status === "error" && !Object.keys(e).length ? (state.error ?? null) : null} />
      <Button type="submit" size="lg" className="h-12 w-full rounded-full text-base sm:w-auto sm:px-8" disabled={pending}>
        {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
        Send message
      </Button>
    </form>
  )
}
