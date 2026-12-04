"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { ArrowRightIcon, ChevronDownIcon, Loader2Icon, LockIcon, StarIcon } from "lucide-react"
import { describedBy, FormField } from "@/components/form-field"
import { useRequestId } from "@/lib/use-request-id"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { FormError } from "@/components/ui/form-error"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Honeypot, HONEYPOT_FIELD } from "@/components/honeypot"
import { Turnstile } from "@/components/turnstile"
import { submitFeedback } from "../public-actions"
import { CONTACT_REQUIRED_MESSAGE } from "../constants"
import { StarRating } from "./star-rating"

const MESSAGE_MAX = 2000
const DETAILS = [
  { key: "food", label: "Food & drinks" },
  { key: "service", label: "Service" },
  { key: "atmosphere", label: "Atmosphere" },
] as const

/** Lime disc springs in, two rings ripple out, then the tick draws itself. */
function SuccessTick() {
  return (
    <span className="relative mt-2 mb-1 grid size-16 place-items-center" aria-hidden>
      <span className="ripple absolute inset-0 rounded-full bg-brand-lime [--i:3]" />
      <span className="ripple absolute inset-0 rounded-full bg-brand-lime [--i:6]" />
      <span className="pop relative grid size-16 place-items-center rounded-full bg-brand-lime shadow-[0_8px_24px_rgb(199_243_107/0.55)] [--i:1]">
        <svg viewBox="0 0 24 24" className="size-8" fill="none">
          <path
            d="M5 12.5l4.5 4.5L19 7.5"
            stroke="#111111"
            strokeWidth={2.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="draw [--i:4] [--len:22]"
          />
        </svg>
      </span>
    </span>
  )
}

const CARD = "rounded-2xl bg-white shadow-[0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-black/[0.05]"

export function FeedbackForm({
  restaurantId,
  restaurantSlug,
  restaurantName,
  googleReviewUrl,
  headingLevel = "h1",
  onDone,
}: {
  restaurantId: string
  restaurantSlug: string
  restaurantName: string
  /** Shown to every guest after submitting, whatever their rating (no review gating). */
  googleReviewUrl: string | null
  /** "h2" inside the restaurant page sheet (the page already has an h1). */
  headingLevel?: "h1" | "h2"
  /** In a sheet, "Done" closes it instead of navigating. */
  onDone?: () => void
}) {
  const Heading = headingLevel
  const [ratings, setRatings] = useState({ overall: 0, food: 0, service: 0, atmosphere: 0 })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [showContact, setShowContact] = useState(false)
  const [length, setLength] = useState(0)
  const [pending, startTransition] = useTransition()
  const request = useRequestId()

  function onSubmit(formData: FormData) {
    setFormError(null)
    if (ratings.overall === 0) {
      setErrors({ overall: "Please choose an overall rating." })
      return
    }
    if (showContact && !String(formData.get("contactPhone") ?? "").trim() && !String(formData.get("contactEmail") ?? "").trim()) {
      setErrors({ contactPhone: CONTACT_REQUIRED_MESSAGE, contactEmail: CONTACT_REQUIRED_MESSAGE })
      document.getElementById("contactPhone")?.focus()
      return
    }
    startTransition(async () => {
      const result = await submitFeedback({
        restaurantId,
        requestId: request.current(),
        ...ratings,
        message: String(formData.get("message") ?? ""),
        contactName: showContact ? String(formData.get("contactName") ?? "") : "",
        contactEmail: showContact ? String(formData.get("contactEmail") ?? "") : "",
        contactPhone: showContact ? String(formData.get("contactPhone") ?? "") : "",
        website: String(formData.get(HONEYPOT_FIELD) ?? ""),
        contactConsent: showContact,
        turnstileToken: String(formData.get("cf-turnstile-response") ?? ""),
      })
      if (result.ok) {
        request.next()
        setSent(true)
        if (!onDone) window.scrollTo({ top: 0, behavior: "smooth" })
      } else {
        setErrors(result.fieldErrors ?? {})
        setFormError(result.error)
      }
    })
  }

  if (sent) {
    return (
      <div className={`${CARD} rise flex flex-col items-center gap-3 p-6 text-center`} role="status">
        <SuccessTick />
        <h2 className="text-h2 rise mt-1 font-bold [--i:6]">Thank you!</h2>
        <p className="rise max-w-xs text-sm leading-relaxed text-muted-foreground [--i:7]">
          Your feedback was sent privately to {restaurantName}. Your comments are never posted publicly.
        </p>
        {googleReviewUrl ? (
          <div className="rise mt-2 w-full rounded-2xl bg-muted/60 p-4 text-left [--i:9]">
            <p className="text-sm">Would you also like to leave a public review on Google? It&apos;s completely optional.</p>
            <Button asChild variant="outline" className="mt-3 min-h-11 w-full bg-white">
              <a href={googleReviewUrl} target="_blank" rel="noopener noreferrer" data-track="review_click">
                <StarIcon className="fill-amber-400 stroke-amber-500" aria-hidden /> Review on Google
              </a>
            </Button>
          </div>
        ) : null}
        {onDone ? (
          <Button type="button" className="rise mt-2 min-h-11 w-full [--i:10]" onClick={onDone}>
            Done
          </Button>
        ) : (
          <Button asChild className="rise mt-2 min-h-11 w-full [--i:10]">
            <Link href={`/b/${restaurantSlug}`}>Done</Link>
          </Button>
        )}
      </div>
    )
  }

  return (
    // onSubmit (not `action`): React resets a form after its action runs, which wiped the
    // guest's comment and unticked "may contact me" whenever validation failed.
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit(new FormData(e.currentTarget))
      }}
      className="space-y-4"
      noValidate
    >
      <section className={`${CARD} rise p-5 text-center`}>
        <Heading className="text-2xl font-bold tracking-tight">How was your visit?</Heading>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          Your feedback is private and goes directly to the restaurant.
        </p>
        <div className="mt-4">
          <StarRating
            name="overall"
            label="Overall experience"
            variant="hero"
            value={ratings.overall}
            onChange={(v) => {
              setRatings((r) => ({ ...r, overall: v }))
              setErrors((e) => ({ ...e, overall: "" }))
            }}
            required
            error={errors.overall}
          />
        </div>
      </section>

      <details className={`${CARD} rise group overflow-hidden [--i:1]`}>
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-3">
            <span className="font-heading font-semibold">Rate more details</span>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">Optional</span>
          </span>
          <ChevronDownIcon className="size-5 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <div className="space-y-2 border-t px-5 pt-3 pb-4">
          {DETAILS.map(({ key, label }) => (
            <StarRating
              key={key}
              name={key}
              label={label}
              value={ratings[key]}
              onChange={(v) => setRatings((r) => ({ ...r, [key]: v }))}
            />
          ))}
        </div>
      </details>

      <div className={`${CARD} rise p-4 [--i:2]`}>
        <FormField id="message" label="Your comments (optional)" error={errors.message}>
          <Textarea
            id="message"
            name="message"
            rows={3}
            maxLength={MESSAGE_MAX}
            onChange={(e) => setLength(e.target.value.length)}
            className="resize-none bg-muted/40"
            placeholder="Tell us more about your experience"
            aria-invalid={errors.message ? true : undefined}
            aria-describedby={describedBy("message", errors.message) ?? "message-count"}
          />
        </FormField>
        <p id="message-count" className="mt-1.5 text-right text-xs text-muted-foreground">
          {length.toLocaleString("en-US")} / {MESSAGE_MAX.toLocaleString("en-US")}
        </p>
      </div>

      {/* Honeypot — hidden from people and assistive tech. */}
      <Honeypot />

      <div className={`${CARD} rise space-y-3 p-4 [--i:3]`}>
        {/* Label linked by htmlFor (not wrapping): a wrapping label can toggle the button twice. */}
        <div className="flex items-start gap-3">
          <Checkbox
            id="contactConsent"
            checked={showContact}
            onCheckedChange={(v) => setShowContact(v === true)}
            className="mt-0.5"
            aria-describedby="contact-hint"
          />
          <div className="flex flex-col">
            <label htmlFor="contactConsent" className="cursor-pointer text-sm leading-tight font-medium">
              {restaurantName} may contact me about my feedback
            </label>
            <span id="contact-hint" className="mt-0.5 text-xs text-muted-foreground">
              Add a phone number or email. Only the restaurant sees these details.
            </span>
          </div>
        </div>
        {showContact ? (
          <div className="space-y-3 border-t pt-3">
            <FormField id="contactName" label="Your name" error={errors.contactName}>
              <Input id="contactName" name="contactName" autoComplete="name" className="h-11 bg-white" />
            </FormField>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField id="contactPhone" label="Phone" error={errors.contactPhone}>
                <Input
                  id="contactPhone"
                  name="contactPhone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="0300 1234567"
                  className="h-11 bg-white"
                  aria-invalid={errors.contactPhone ? true : undefined}
                />
              </FormField>
              <FormField id="contactEmail" label="Email" error={errors.contactEmail}>
                <Input
                  id="contactEmail"
                  name="contactEmail"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  className="h-11 bg-white"
                  aria-invalid={errors.contactEmail ? true : undefined}
                />
              </FormField>
            </div>
          </div>
        ) : null}
      </div>

      <p className="flex items-start gap-3 px-2 text-xs leading-snug text-muted-foreground">
        <LockIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
        Your comments go only to the restaurant and are never published. Your star rating counts toward the average shown on its
        Mooko page.
      </p>

      <Turnstile className="flex justify-center" />
      <FormError message={formError} />
      <Button type="submit" size="lg" className="h-[3.25rem] w-full rounded-2xl text-base" disabled={pending}>
        {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
        Send Feedback
        {pending ? null : <ArrowRightIcon aria-hidden />}
      </Button>
    </form>
  )
}
