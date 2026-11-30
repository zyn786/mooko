"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { CheckCircle2Icon, Loader2Icon, StarIcon } from "lucide-react"
import { describedBy, FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { FormError } from "@/components/ui/form-error"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { submitFeedback } from "../public-actions"
import { StarRating } from "./star-rating"

export function FeedbackForm({
  restaurantId,
  restaurantSlug,
  restaurantName,
  googleReviewUrl,
}: {
  restaurantId: string
  restaurantSlug: string
  restaurantName: string
  /** Shown to every guest after submitting, whatever their rating (no review gating). */
  googleReviewUrl: string | null
}) {
  const [ratings, setRatings] = useState({ overall: 0, food: 0, service: 0, atmosphere: 0 })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [showContact, setShowContact] = useState(false)
  const [pending, startTransition] = useTransition()

  function onSubmit(formData: FormData) {
    setFormError(null)
    if (ratings.overall === 0) {
      setErrors({ overall: "Please choose an overall rating." })
      return
    }
    startTransition(async () => {
      const result = await submitFeedback({
        restaurantId,
        ...ratings,
        message: String(formData.get("message") ?? ""),
        contactName: String(formData.get("contactName") ?? ""),
        contactEmail: String(formData.get("contactEmail") ?? ""),
        contactPhone: String(formData.get("contactPhone") ?? ""),
        website: String(formData.get("website") ?? ""),
      })
      if (result.ok) {
        setSent(true)
        window.scrollTo({ top: 0, behavior: "smooth" })
      } else {
        setErrors(result.fieldErrors ?? {})
        setFormError(result.error)
      }
    })
  }

  if (sent) {
    return (
      <div className="space-y-5 py-6 text-center" role="status">
        <CheckCircle2Icon className="mx-auto size-12 text-success" aria-hidden />
        <h2 className="text-2xl font-bold">Thank you!</h2>
        <p className="text-muted-foreground">
          Your feedback was sent privately to {restaurantName}. It isn&apos;t posted anywhere public.
        </p>
        {googleReviewUrl ? (
          <div className="rounded-2xl border p-4 text-left">
            <p className="text-sm">Would you also like to leave a public review on Google? It&apos;s completely optional.</p>
            <Button asChild variant="outline" className="mt-3 h-11 w-full">
              <a href={googleReviewUrl} target="_blank" rel="noopener noreferrer" data-track="review_click">
                <StarIcon aria-hidden /> Review on Google
              </a>
            </Button>
          </div>
        ) : null}
        <Button asChild className="h-12 w-full">
          <Link href={`/b/${restaurantSlug}`}>Back to {restaurantName}</Link>
        </Button>
      </div>
    )
  }

  return (
    <form action={onSubmit} className="space-y-6" noValidate>
      <StarRating
        name="overall"
        label="How was your visit?"
        value={ratings.overall}
        onChange={(v) => {
          setRatings((r) => ({ ...r, overall: v }))
          setErrors((e) => ({ ...e, overall: "" }))
        }}
        required
        error={errors.overall}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        {(["food", "service", "atmosphere"] as const).map((key) => (
          <StarRating
            key={key}
            name={key}
            size="md"
            label={key === "food" ? "Food" : key === "service" ? "Service" : "Atmosphere"}
            value={ratings[key]}
            onChange={(v) => setRatings((r) => ({ ...r, [key]: v }))}
          />
        ))}
      </div>

      <FormField id="message" label="Anything you'd like to tell us? (optional)" error={errors.message}>
        <Textarea
          id="message"
          name="message"
          rows={4}
          maxLength={2000}
          className="bg-white"
          placeholder="What did you enjoy? What could we do better?"
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={describedBy("message", errors.message)}
        />
      </FormField>

      {/* Honeypot — hidden from people and assistive tech. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 overflow-hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {showContact ? (
        <div className="space-y-4 rounded-2xl border p-4">
          <p className="text-sm text-muted-foreground">
            Only {restaurantName} sees these details, in case they want to follow up.
          </p>
          <FormField id="contactName" label="Name" error={errors.contactName}>
            <Input id="contactName" name="contactName" autoComplete="name" className="h-11 bg-white" />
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
        </div>
      ) : (
        <Button type="button" variant="ghost" className="h-11 px-0 underline-offset-4 hover:underline" onClick={() => setShowContact(true)}>
          Add contact details so they can reply (optional)
        </Button>
      )}

      <FormError message={formError} />
      <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={pending}>
        {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
        Send privately
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        Your feedback goes only to {restaurantName}. It is not published.
      </p>
    </form>
  )
}
