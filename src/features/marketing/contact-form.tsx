"use client"

import { useActionState } from "react"
import { Loader2Icon } from "lucide-react"
import { describedBy, FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { FormError } from "@/components/ui/form-error"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Honeypot } from "@/components/honeypot"
import { Turnstile } from "@/components/turnstile"
import { sendContactRequest, type ContactState } from "./contact"

const initial: ContactState = { status: "idle" }

/** Draw-in stroke for SVG parts: scale from their own centre (not the SVG origin). */
const FILL_BOX = "origin-center [transform-box:fill-box]"

/**
 * Sent state: a letter rising out of an open envelope, a flight path to a paper plane,
 * a check that draws itself and a few sparkles. Transform/opacity/stroke only, no loops;
 * every bit of motion is off under prefers-reduced-motion.
 */
function SentIllustration() {
  return (
    <svg aria-hidden viewBox="0 0 220 170" fill="none" className="w-56 max-w-full sm:w-60">
      {/* Backdrop */}
      <circle className={`pop ${FILL_BOX}`} cx="112" cy="96" r="62" fill="#C7F36B" />
      <circle cx="112" cy="96" r="62" stroke="#111111" strokeOpacity="0.06" strokeWidth="2" />
      <circle
        cx="112"
        cy="96"
        r="76"
        stroke="#111111"
        strokeOpacity="0.07"
        strokeWidth="1.5"
        strokeDasharray="1 7"
        strokeLinecap="round"
      />

      {/* Flight path → paper plane */}
      <path
        d="M84 62C70 44 52 44 46 54c-6 10 8 18 20 8 9-8 8-26 22-34 12-6 38-8 56-4"
        stroke="#111111"
        strokeOpacity="0.35"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="3 6"
      />
      <g transform="translate(150 18) rotate(12)">
        <g className={`pop ${FILL_BOX} [--i:5]`}>
          <path d="M0 14 34 0 24 30 15 20Z" fill="#FFFFFF" stroke="#111111" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M15 20 34 0 10 17" stroke="#111111" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M15 20 14 29 19 24" fill="#111111" stroke="#111111" strokeWidth="2" strokeLinejoin="round" />
        </g>
      </g>

      {/* Envelope back + open flap */}
      <rect x="70" y="84" width="84" height="56" rx="10" fill="#E8EAE5" stroke="#111111" strokeWidth="3" />
      <path d="M72 90 112 62 152 90" fill="#F8F9F6" stroke="#111111" strokeWidth="3" strokeLinejoin="round" />

      {/* Letter rising out */}
      <g className="rise [--i:1]">
        <rect x="82" y="56" width="60" height="58" rx="6" fill="#FFFFFF" stroke="#111111" strokeWidth="3" />
        <rect x="92" y="67" width="26" height="5" rx="2.5" fill="#111111" />
        <rect x="92" y="78" width="40" height="4" rx="2" fill="#111111" fillOpacity="0.18" />
        <rect x="92" y="87" width="34" height="4" rx="2" fill="#111111" fillOpacity="0.18" />
        <rect x="92" y="96" width="38" height="4" rx="2" fill="#111111" fillOpacity="0.18" />
      </g>

      {/* Envelope front pocket */}
      <path
        d="M70 96 112 120 154 96V130a10 10 0 0 1-10 10H80a10 10 0 0 1-10-10Z"
        fill="#FFFFFF"
        stroke="#111111"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M71 137 101 113M153 137 123 113" stroke="#111111" strokeOpacity="0.15" strokeWidth="2.5" strokeLinecap="round" />

      {/* Check badge */}
      <g className={`pop ${FILL_BOX} [--i:3]`}>
        <circle cx="154" cy="134" r="17" fill="#111111" />
        <circle cx="154" cy="134" r="17" stroke="#FFFFFF" strokeWidth="4" />
      </g>
      <path
        className="draw [--i:4] [--len:24]"
        d="m146.5 134 5 5 10-10.5"
        stroke="#C7F36B"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Sparkles */}
      <path className={`pop ${FILL_BOX} [--i:6]`} d="M40 104c0 6 3 9 9 9-6 0-9 3-9 9 0-6-3-9-9-9 6 0 9-3 9-9Z" fill="#111111" />
      <path className={`pop ${FILL_BOX} [--i:7]`} d="M186 74c0 4 2 6 6 6-4 0-6 2-6 6 0-4-2-6-6-6 4 0 6-2 6-6Z" fill="#111111" />
      <circle cx="58" cy="138" r="3.5" fill="#111111" fillOpacity="0.25" />
      <circle cx="190" cy="118" r="3" fill="#111111" fillOpacity="0.25" />
    </svg>
  )
}
export function ContactForm() {
  const [state, action, pending] = useActionState(sendContactRequest, initial)
  const v = state.values ?? {}
  const e = state.fieldErrors ?? {}

  if (state.status === "sent") {
    return (
      <div
        role="status"
        className="pop flex flex-col items-center rounded-3xl bg-background bg-dots px-6 py-12 text-center ring-1 ring-black/[0.05] sm:py-12"
      >
        <SentIllustration />
        <p className="mt-6 font-heading text-2xl font-extrabold text-balance">Thanks, we got your message.</p>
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
      className="space-y-5 rounded-3xl bg-white p-6 shadow-[0_8px_30px_rgb(17_17_17/0.06)] ring-1 ring-black/[0.05] sm:p-8"
    >
      <div>
        <h3 className="text-h3 font-heading font-extrabold">Send us a message</h3>
        <p className="mt-1 text-sm text-muted-foreground">We&apos;ll reply by email.</p>
      </div>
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
          placeholder="Tell us a little about your restaurant or question."
          className="min-h-32 bg-white transition-shadow duration-200 focus-visible:shadow-[0_0_0_4px_rgb(199_243_107/0.4)]"
          aria-invalid={e.message ? true : undefined}
          aria-describedby={describedBy("message", e.message)}
        />
      </FormField>
      {/* Honeypot — hidden from people and assistive tech. */}
      <Honeypot />

      <Turnstile />
      <FormError message={state.status === "error" && !Object.keys(e).length ? (state.error ?? null) : null} />
      <Button type="submit" size="lg" className="min-h-12 w-full rounded-full text-base sm:w-auto sm:px-8" disabled={pending}>
        {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
        Send message
      </Button>
    </form>
  )
}
