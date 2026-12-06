"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import Link from "next/link"
import {
  ArmchairIcon,
  CameraIcon,
  CheckIcon,
  CircleAlertIcon,
  ConciergeBellIcon,
  ExternalLinkIcon,
  ImagePlusIcon,
  Loader2Icon,
  LockIcon,
  MusicIcon,
  PhoneIcon,
  SendIcon,
  StarIcon,
  UploadIcon,
  UserIcon,
  UtensilsIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react"
import { cn } from "cn"
import { useRequestId } from "@/lib/use-request-id"
import { prepareImage } from "@/lib/image-prep"
import { Button } from "@/components/ui/button"
import { FormError } from "@/components/ui/form-error"
import { Honeypot, HONEYPOT_FIELD } from "@/components/honeypot"
import { Turnstile } from "@/components/turnstile"
import { submitFeedback } from "../public-actions"
import {
  FEEDBACK_HIGHLIGHTS,
  type FeedbackHighlight,
  NAME_REQUIRED_MESSAGE,
  PHONE_REQUIRED_MESSAGE,
  RATING_WORDS,
} from "../constants"

const MESSAGE_MAX = 2000
const HIGHLIGHT_ICON: Record<FeedbackHighlight, LucideIcon> = {
  food: UtensilsIcon,
  service: ConciergeBellIcon,
  vibe: MusicIcon,
  space: ArmchairIcon,
}

const GROUP = "rounded-2xl border bg-muted/50"
const FIELD_LABEL = "px-1 text-sm font-medium"
/** White field box (base design: 1px #D4D4CE border, 12px radius, 48px tall on phones). */
const FIELD_BOX =
  "flex min-w-0 items-center gap-2 rounded-xl border border-input bg-white px-3 transition-[border-color,box-shadow] focus-within:border-foreground/40 focus-within:ring-3 focus-within:ring-ring/20"
const FIELD_INPUT =
  "w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted-foreground aria-[invalid=true]:placeholder:text-destructive"
const LIME_BUTTON =
  "pressable h-[3.25rem] w-full rounded-xl bg-brand-lime text-base font-semibold text-brand-black ring-1 ring-black/10 ring-inset hover:bg-brand-lime-strong"

type Photo = { file: File; url: string }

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
  /** Shown to every guest, before and after sending, whatever their rating (no review gating). */
  googleReviewUrl: string | null
  /** "h2" inside the restaurant page sheet (the page already has an h1). */
  headingLevel?: "h1" | "h2"
  /** In a sheet, "Done" closes it instead of navigating. */
  onDone?: () => void
}) {
  const Heading = headingLevel
  const [rating, setRating] = useState(0)
  const [highlights, setHighlights] = useState<FeedbackHighlight[]>([])
  const [photo, setPhoto] = useState<Photo | null>(null)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [sent, setSent] = useState<{ name: string; rating: number; photo: boolean } | null>(null)
  const [pending, startTransition] = useTransition()
  const request = useRequestId()
  const fileInput = useRef<HTMLInputElement>(null)
  const cameraInput = useRef<HTMLInputElement>(null)

  // Free the preview URL when it's replaced or the form goes away.
  useEffect(() => () => (photo ? URL.revokeObjectURL(photo.url) : undefined), [photo])

  function clearError(key: string) {
    setErrors((e) => (e[key] ? { ...e, [key]: "" } : e))
  }

  async function onPhotoChosen(input: HTMLInputElement) {
    const file = input.files?.[0]
    input.value = "" // so picking the same photo again still fires onChange
    if (!file) return
    setPhotoBusy(true)
    clearError("photo")
    const result = await prepareImage(file, "feedback")
    setPhotoBusy(false)
    if ("error" in result) {
      setErrors((e) => ({ ...e, photo: result.error }))
      return
    }
    setPhoto({ file: result.file, url: URL.createObjectURL(result.file) })
  }

  function onSubmit(formData: FormData) {
    setFormError(null)
    const name = String(formData.get("contactName") ?? "").trim()
    const phone = String(formData.get("contactPhone") ?? "").trim()
    const next: Record<string, string> = {}
    if (rating === 0) next.overall = "Tap a star to rate your visit."
    if (!name) next.contactName = NAME_REQUIRED_MESSAGE
    if (!phone) next.contactPhone = PHONE_REQUIRED_MESSAGE
    if (Object.values(next).some(Boolean)) {
      setErrors(next)
      document.getElementById(next.overall ? "rating-1" : next.contactName ? "contactName" : "contactPhone")?.focus()
      return
    }
    startTransition(async () => {
      const result = await submitFeedback({
        restaurantId,
        requestId: request.current(),
        overall: rating,
        highlights,
        message: String(formData.get("message") ?? ""),
        contactName: name,
        contactPhone: phone,
        photo: photo?.file,
        website: String(formData.get(HONEYPOT_FIELD) ?? ""),
        turnstileToken: String(formData.get("cf-turnstile-response") ?? ""),
      })
      if (result.ok) {
        request.next()
        setSent({ name, rating, photo: Boolean(photo) })
        if (!onDone) window.scrollTo({ top: 0, behavior: "smooth" })
      } else {
        setErrors(result.fieldErrors ?? {})
        setFormError(result.error)
      }
    })
  }

  const reviewBar = googleReviewUrl ? <GoogleReviewBar href={googleReviewUrl} /> : null

  if (sent) {
    return (
      <div className="space-y-4">
        <div className="rise flex flex-col items-center gap-3 py-4 text-center" role="status">
          <span
            aria-hidden
            className="pop grid size-16 place-items-center rounded-full bg-brand-black text-brand-lime shadow-lg ring-4 ring-brand-lime/40"
          >
            <CheckIcon className="size-8" strokeWidth={2.75} />
          </span>
          <h2 className="mt-1 text-xl font-bold break-words">Thanks, {sent.name}!</h2>
          <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
            Your note was sent privately to {restaurantName}. It&apos;s never posted publicly.
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-black px-3 py-1.5 text-xs font-semibold text-brand-lime tabular-nums">
            <StarIcon className="size-3.5 fill-current" aria-hidden />
            {sent.rating} / 5{sent.photo ? " · Photo attached" : ""} · Delivered privately
          </span>
        </div>
        {onDone ? (
          <Button type="button" className={LIME_BUTTON} onClick={onDone}>
            Done
          </Button>
        ) : (
          <Button asChild className={LIME_BUTTON}>
            <Link href={`/b/${restaurantSlug}`}>Back to {restaurantName}</Link>
          </Button>
        )}
        {reviewBar}
      </div>
    )
  }

  const contactError = errors.contactName || errors.contactPhone

  return (
    <div className="space-y-3">
      {/* onSubmit (not `action`): React resets a form after its action runs, which wiped the guest's
          note whenever validation failed. */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          onSubmit(new FormData(e.currentTarget))
        }}
        className="space-y-3"
        noValidate
      >
        {/* Rating + what stood out */}
        <section className={cn(GROUP, "space-y-2.5 p-3")}>
          <div className="flex items-center justify-between gap-2">
            <Heading className="font-heading text-base font-semibold">How was your visit?</Heading>
            <p aria-live="polite" className="shrink-0">
              {rating > 0 ? (
                <span
                  key={rating}
                  className="pop inline-flex rounded-full bg-brand-black px-2.5 py-1 text-xs font-semibold text-brand-lime tabular-nums"
                >
                  {rating} / 5 · {RATING_WORDS[rating - 1]}
                </span>
              ) : (
                <span className="text-xs text-muted-foreground">Tap a star</span>
              )}
            </p>
          </div>

          <fieldset aria-describedby={errors.overall ? "overall-error" : undefined}>
            <legend className="sr-only">Overall experience (required)</legend>
            <div
              className={cn(
                "flex items-center gap-1.5 rounded-xl border bg-white p-1.5",
                errors.overall && "border-destructive/60",
              )}
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n} className="min-w-0 flex-1 cursor-pointer">
                  <input
                    id={`rating-${n}`}
                    type="radio"
                    name="overall"
                    value={n}
                    checked={rating === n}
                    onChange={() => {
                      setRating(n)
                      clearError("overall")
                    }}
                    className="peer sr-only"
                    aria-label={`${n} star${n > 1 ? "s" : ""} – ${RATING_WORDS[n - 1]}`}
                  />
                  <span
                    className={cn(
                      "grid h-11 place-items-center rounded-lg transition-colors duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-ring motion-reduce:transition-none",
                      n <= rating ? "bg-brand-black text-brand-lime shadow-sm" : "text-muted-foreground hover:bg-muted",
                    )}
                  >
                    <StarIcon aria-hidden className={cn("size-5", n <= rating && "fill-current")} />
                  </span>
                </label>
              ))}
            </div>
            {errors.overall ? (
              <p id="overall-error" role="alert" className="mt-1.5 text-xs font-medium text-destructive">
                {errors.overall}
              </p>
            ) : null}
          </fieldset>

          <div role="group" aria-label="What stood out (optional)" className="grid grid-cols-4 gap-1">
            {FEEDBACK_HIGHLIGHTS.map(({ value, label }) => {
              const on = highlights.includes(value)
              const Icon = HIGHLIGHT_ICON[value]
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setHighlights((h) => (on ? h.filter((v) => v !== value) : [...h, value]))}
                  className={cn(
                    "pressable inline-flex h-11 min-w-0 items-center justify-center gap-1 rounded-full px-1 text-xs font-medium transition-colors",
                    on ? "bg-brand-black text-brand-lime" : "border bg-white hover:bg-muted",
                  )}
                >
                  <Icon className="size-3.5 shrink-0" aria-hidden />
                  <span className="truncate">{label}</span>
                </button>
              )
            })}
          </div>
        </section>

        {/* Contact, note, photo: labelled white fields (base design forms), photo as a dashed tile. */}
        <div className="space-y-4">
          <div className="grid gap-3 min-[360px]:grid-cols-2">
            <label className="flex min-w-0 flex-col gap-1.5">
              <span className={FIELD_LABEL}>
                Your name <span aria-hidden className="text-destructive">*</span>
              </span>
              <span className={cn(FIELD_BOX, "h-12", errors.contactName && "border-destructive")}>
                <UserIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <input
                  id="contactName"
                  name="contactName"
                  autoComplete="name"
                  maxLength={80}
                  aria-required
                  aria-invalid={errors.contactName ? true : undefined}
                  aria-describedby={contactError ? "contact-error" : undefined}
                  onChange={() => clearError("contactName")}
                  className={cn(FIELD_INPUT, "h-full")}
                />
              </span>
            </label>
            <label className="flex min-w-0 flex-col gap-1.5">
              <span className={FIELD_LABEL}>
                Phone number <span aria-hidden className="text-destructive">*</span>
              </span>
              <span className={cn(FIELD_BOX, "h-12", errors.contactPhone && "border-destructive")}>
                <PhoneIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <input
                  id="contactPhone"
                  name="contactPhone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="03xx xxxxxxx"
                  aria-required
                  aria-invalid={errors.contactPhone ? true : undefined}
                  aria-describedby={contactError ? "contact-error" : undefined}
                  onChange={() => clearError("contactPhone")}
                  className={cn(FIELD_INPUT, "h-full")}
                />
              </span>
            </label>
          </div>
          {contactError ? (
            <p id="contact-error" role="alert" className="-mt-2 flex items-start gap-1.5 px-1 text-sm text-destructive">
              <CircleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
              {errors.contactName && errors.contactPhone && errors.contactPhone === PHONE_REQUIRED_MESSAGE
                ? "Please enter your name and phone number."
                : contactError}
            </p>
          ) : null}

          <label className="flex flex-col gap-1.5">
            <span className={FIELD_LABEL}>
              Note for the team <span className="font-normal text-muted-foreground">(optional)</span>
            </span>
            <textarea
              id="message"
              name="message"
              rows={3}
              maxLength={MESSAGE_MAX}
              placeholder="What went well, what could be better…"
              aria-invalid={errors.message ? true : undefined}
              className={cn(
                FIELD_INPUT,
                FIELD_BOX,
                "min-h-28 resize-none py-3 leading-snug",
                errors.message && "border-destructive",
              )}
            />
          </label>
          {errors.message ? (
            <p role="alert" className="-mt-2 flex items-start gap-1.5 px-1 text-sm text-destructive">
              <CircleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
              {errors.message}
            </p>
          ) : null}

          {/* Photo: take one with the camera (touch devices) or pick from the library. */}
          <input
            ref={fileInput}
            id="feedback-photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => void onPhotoChosen(e.currentTarget)}
          />
          <input
            ref={cameraInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => void onPhotoChosen(e.currentTarget)}
          />
          <div className="flex flex-col gap-1.5">
            <span className={FIELD_LABEL}>
              Photo <span className="font-normal text-muted-foreground">(optional)</span>
            </span>
            {photo ? (
              <div className="flex items-center gap-3 rounded-2xl border bg-white p-2 pr-3">
                {/* eslint-disable-next-line @next/next/no-img-element -- local preview (blob: URL) */}
                <img src={photo.url} alt="" className="size-14 shrink-0 rounded-xl object-cover" />
                <span className="flex min-w-0 flex-1 items-center gap-1.5 text-sm font-medium">
                  <CheckIcon className="size-4 shrink-0 text-success" aria-hidden /> Photo attached
                </span>
                <button
                  type="button"
                  onClick={() => setPhoto(null)}
                  className="pressable inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full border bg-white px-3 text-xs font-semibold hover:bg-muted"
                >
                  <XIcon className="size-3.5" aria-hidden /> Remove<span className="sr-only"> photo</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-input bg-white/60 px-4 py-4 text-center">
                <span className="flex items-center gap-2 text-sm text-muted-foreground">
                  {photoBusy ? (
                    <>
                      <Loader2Icon className="size-4 animate-spin" aria-hidden /> Preparing photo…
                    </>
                  ) : (
                    <>
                      <ImagePlusIcon className="size-4" aria-hidden /> Show us what you mean
                    </>
                  )}
                </span>
                <div className="flex w-full gap-2">
                  <button
                    type="button"
                    disabled={photoBusy}
                    onClick={() => cameraInput.current?.click()}
                    className="pressable inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border bg-white px-3 text-sm font-semibold whitespace-nowrap hover:bg-muted disabled:opacity-60 [@media(pointer:fine)]:hidden"
                  >
                    <CameraIcon className="size-4" aria-hidden /> Camera<span className="sr-only"> (take a photo)</span>
                  </button>
                  <button
                    type="button"
                    disabled={photoBusy}
                    onClick={() => fileInput.current?.click()}
                    className="pressable inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border bg-white px-3 text-sm font-semibold whitespace-nowrap hover:bg-muted disabled:opacity-60"
                  >
                    <UploadIcon className="size-4" aria-hidden /> Upload<span className="sr-only"> a photo</span>
                  </button>
                </div>
              </div>
            )}
            {errors.photo ? (
              <p role="alert" className="flex items-start gap-1.5 px-1 text-sm text-destructive">
                <CircleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
                {errors.photo}
              </p>
            ) : null}
          </div>

          <p className="flex items-start gap-1.5 px-1 text-xs leading-snug text-muted-foreground">
            <LockIcon className="mt-px size-3.5 shrink-0" aria-hidden />
            <span>
              Only {restaurantName} sees your note, name, phone and photo. Your star rating counts toward its average.
            </span>
          </p>
        </div>

        {/* Honeypot — hidden from people and assistive tech. */}
        <Honeypot />
        <Turnstile className="flex justify-center" />
        <FormError message={formError} />
        <Button type="submit" className={LIME_BUTTON} disabled={pending || photoBusy}>
          {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : <SendIcon aria-hidden />}
          Send Private Feedback
        </Button>
      </form>
      {reviewBar}
    </div>
  )
}

/** Public review is always offered, whatever the rating (no review gating). */
function GoogleReviewBar({ href }: { href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      data-track="review_click"
      className={cn(GROUP, "pressable flex min-h-14 items-center justify-between gap-2 px-3 py-2 hover:bg-muted")}
    >
      <span className="flex min-w-0 items-center gap-2.5">
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-black text-brand-lime">
          <StarIcon className="size-4 fill-current" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">Leave a Google review</span>
          <span className="block truncate text-xs text-muted-foreground">Optional · shared publicly</span>
        </span>
      </span>
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-black px-3 py-1.5 text-xs font-semibold text-brand-lime">
        Open <ExternalLinkIcon className="size-3.5" aria-hidden />
        <span className="sr-only"> (opens in a new tab)</span>
      </span>
    </a>
  )
}
