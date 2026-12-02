"use client"

import { useActionState } from "react"
import { Loader2Icon } from "lucide-react"
import { describedBy, FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { FormError } from "@/components/ui/form-error"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Turnstile } from "@/components/turnstile"
import { sendContactRequest, type ContactState } from "./contact"

const initial: ContactState = { status: "idle" }

export function ContactForm() {
  const [state, action, pending] = useActionState(sendContactRequest, initial)
  const v = state.values ?? {}
  const e = state.fieldErrors ?? {}

  if (state.status === "sent") {
    return (
      <div role="status" className="pop rounded-3xl bg-background p-8 text-center ring-1 ring-black/[0.05]">
        <p className="font-heading text-2xl font-extrabold">Thanks, we got your message.</p>
        <p className="mt-2 text-muted-foreground">We&apos;ll reply by email as soon as we can.</p>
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
    <form key={JSON.stringify(v)} action={action} noValidate className="space-y-5 rounded-3xl bg-white p-6 shadow-[0_8px_30px_rgb(17_17_17/0.06)] ring-1 ring-black/[0.05] sm:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        {field("name", "Your name", { autoComplete: "name" })}
        {field("email", "Email", { type: "email", inputMode: "email", autoComplete: "email", autoCapitalize: "none" })}
        {field("phone", "Phone (optional)", { type: "tel", inputMode: "tel", autoComplete: "tel", placeholder: "0300 1234567" })}
        {field("restaurantName", "Restaurant (optional)", { autoComplete: "organization" })}
      </div>
      {field("city", "City (optional)", { autoComplete: "address-level2" })}
      <FormField id="message" label="How can we help?" error={e.message}>
        <Textarea
          id="message"
          name="message"
          rows={5}
          maxLength={2000}
          defaultValue={v.message}
          className="bg-white transition-shadow duration-200 focus-visible:shadow-[0_0_0_4px_rgb(199_243_107/0.4)]"
          aria-invalid={e.message ? true : undefined}
          aria-describedby={describedBy("message", e.message)}
        />
      </FormField>
      {/* Honeypot — hidden from people and assistive tech. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 overflow-hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <Turnstile />
      <FormError message={state.status === "error" && !Object.keys(e).length ? (state.error ?? null) : null} />
      <Button type="submit" size="lg" className="h-12 w-full rounded-full text-base sm:w-auto sm:px-8" disabled={pending}>
        {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
        Send message
      </Button>
    </form>
  )
}
