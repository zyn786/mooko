"use client"

import { useEffect, useId, useMemo, useRef, useState, useTransition, type CSSProperties, type PointerEvent, type ReactNode } from "react"
import Link from "next/link"
import { CameraIcon, CheckIcon, ExternalLinkIcon, Loader2Icon, XIcon } from "lucide-react"
import { cn } from "cn"
import { Mascot, type MascotHandle } from "@/components/mascot/mascot"
import type { Mood } from "@/components/mascot/engine"
import { FormError } from "@/components/ui/form-error"
import { Honeypot, HONEYPOT_FIELD } from "@/components/honeypot"
import { Turnstile } from "@/components/turnstile"
import { useStoredString } from "@/lib/browser-store"
import { prepareImage } from "@/lib/image-prep"
import { formatPhoneForDisplay, normalizePhone } from "@/lib/phone"
import { useRequestId } from "@/lib/use-request-id"
import { submitFeedback } from "../public-actions"
import { FEEDBACK_TOPICS, feedbackSide, HIGHLIGHT_LABEL, PHONE_MESSAGE, RATING_LABELS, type FeedbackHighlight } from "../constants"

const MESSAGE_MAX = 2000
const BUTTON =
  "pressable inline-flex h-12 w-full items-center justify-center gap-2 rounded-full px-6 text-[0.9375rem] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
const SECTION_TITLE = "mb-3 block font-heading text-lg leading-6 font-semibold tracking-tight"
const FIELD =
  "h-12 w-full rounded-xl border border-input bg-white px-4 text-base font-normal outline-none placeholder:text-muted-foreground focus:border-foreground aria-[invalid=true]:border-destructive"

type Rating = 0 | Exclude<Mood, 0>
type Draft = { rating: Rating; topics: FeedbackHighlight[]; note: string }
type Photo = { file: File; url: string }
type Sent = { name: string; phone: string; rating: number }

/** Anything unexpected in storage counts as "nothing saved". */
function parseDraft(raw: string): Draft {
  try {
    const d = JSON.parse(raw) as Partial<Record<keyof Draft, unknown>>
    if ([1, 2, 3, 4, 5].includes(d.rating as number)) {
      return {
        rating: d.rating as Rating,
        topics: Array.isArray(d.topics) ? d.topics.filter((t): t is FeedbackHighlight => typeof t === "string" && t in HIGHLIGHT_LABEL) : [],
        note: typeof d.note === "string" ? d.note.slice(0, MESSAGE_MAX) : "",
      }
    }
  } catch {
    // Nothing saved.
  }
  return { rating: 0, topics: [], note: "" }
}

export type FeedbackFormProps = {
  restaurantId: string
  restaurantSlug: string
  restaurantName: string
  /** Offered to every guest after sending, whatever their rating (no review gating). */
  googleReviewUrl: string | null
  /** "h2" inside the restaurant page sheet (the page already has an h1). */
  headingLevel?: "h1" | "h2"
  /** In a sheet, "Done" closes it instead of navigating. */
  onDone?: () => void
}

/** Rate, tick what it was about, send. One question first; the rest appears with the rating. */
export function FeedbackForm(props: FeedbackFormProps) {
  const [sent, setSent] = useState<Sent | null>(null)
  // A new round starts a fresh form.
  const [round, setRound] = useState(0)
  if (sent) {
    return (
      <Thanks
        {...props}
        sent={sent}
        onAgain={() => {
          setSent(null)
          setRound((n) => n + 1)
        }}
      />
    )
  }
  return <Form key={round} {...props} onSent={setSent} />
}

function Form({
  restaurantId,
  restaurantSlug,
  restaurantName,
  headingLevel: Heading = "h1",
  onDone,
  onSent,
}: FeedbackFormProps & { onSent: (sent: Sent) => void }) {
  // Phones can reload the page after the camera opens, so this tab keeps a draft. Name and number are never saved.
  const [raw, store] = useStoredString("session", `mooko:feedback-draft:${restaurantSlug}`, "")
  const draft = useMemo(() => parseDraft(raw), [raw])
  const { rating, topics, note } = draft
  const save = (changes: Partial<Draft>) => store(JSON.stringify({ ...draft, ...changes }))

  const [photo, setPhoto] = useState<Photo | null>(null)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [reply, setReply] = useState(false)
  const [phoneError, setPhoneError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const request = useRequestId()
  const form = useRef<HTMLFormElement>(null)
  const phoneInput = useRef<HTMLInputElement>(null)
  const mascot = useRef<MascotHandle>(null)
  const titleId = useId()
  const phoneErrorId = useId()

  // Also covers a restored draft: Mooko shows the rating that was already given.
  useEffect(() => {
    mascot.current?.feel(rating)
    mascot.current?.lookAtRating(rating)
  }, [rating])

  // Free the preview when it's replaced or the form goes away.
  useEffect(() => () => (photo ? URL.revokeObjectURL(photo.url) : undefined), [photo])

  function rate(next: Exclude<Rating, 0>) {
    if (rating === 0) growSmoothly(form.current)
    // Another question, other answers.
    save({ rating: next, topics: rating && feedbackSide(rating) === feedbackSide(next) ? topics : [] })
    mascot.current?.react(next)
    if (next === 5) mascot.current?.emote("heart")
  }

  async function onPhotoChosen(input: HTMLInputElement) {
    const file = input.files?.[0]
    input.value = "" // so picking the same photo again still fires onChange
    if (!file) return
    setPhotoBusy(true)
    setPhotoError(null)
    const result = await prepareImage(file, "feedback")
    setPhotoBusy(false)
    if ("error" in result) setPhotoError(result.error)
    else setPhoto({ file: result.file, url: URL.createObjectURL(result.file) })
  }

  function onSubmit(data: FormData) {
    if (!rating) return
    const name = reply ? String(data.get("contactName") ?? "").trim() : ""
    const phone = reply ? normalizePhone(String(data.get("contactPhone") ?? "")) : ""
    setFormError(null)
    setPhoneError(null)
    if (phone === null) {
      setPhoneError(PHONE_MESSAGE)
      phoneInput.current?.focus()
      return
    }
    startTransition(async () => {
      const result = await submitFeedback({
        restaurantId,
        requestId: request.current(),
        overall: rating,
        highlights: topics,
        message: note,
        contactName: name,
        contactPhone: phone,
        photo: photo?.file,
        website: String(data.get(HONEYPOT_FIELD) ?? ""),
        turnstileToken: String(data.get("cf-turnstile-response") ?? ""),
      }).catch(() => null)
      if (!result) {
        setFormError("No connection. Your feedback is still here, so try again.")
      } else if (result.ok) {
        request.next()
        store(null)
        onSent({ name, phone, rating })
        if (!onDone) window.scrollTo({ top: 0, behavior: "smooth" })
      } else {
        setPhoneError(result.fieldErrors?.contactPhone ?? null)
        setPhotoError(result.fieldErrors?.photo ?? null)
        setFormError(result.error)
      }
    })
  }

  const { question, topics: choices } = FEEDBACK_TOPICS[feedbackSide(rating)]

  return (
    // onSubmit (not `action`): React resets a form after its action runs, which wiped what the guest
    // typed whenever something failed.
    <form
      ref={form}
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit(new FormData(e.currentTarget))
      }}
    >
      <div className="bg-brand-black p-5 text-white">
        <Mascot ref={mascot} className="mx-auto" />
        <Heading id={titleId} className="mt-3 text-center font-heading text-[1.75rem] leading-[2.125rem] font-bold tracking-tight">
          How was your visit?
        </Heading>
        <p className="mt-1 mb-5 text-center text-[0.9375rem] leading-[1.375rem] text-[#D4D4CE]">
          Tap or slide. Only {restaurantName} sees it.
        </p>
        <RatingSlider labelledBy={titleId} rating={rating} onRate={rate} onSlide={(at) => mascot.current?.blend(at)} />
      </div>

      {rating ? (
        <div className="rise flex flex-col gap-6 px-5 pt-5">
          <fieldset>
            <legend className={SECTION_TITLE}>{question}</legend>
            <div className="flex flex-wrap gap-2">
              {choices.map(([value, label]) => (
                <label
                  key={value}
                  className="pressable inline-flex h-11 cursor-pointer items-center rounded-full border border-input bg-white px-4 text-[0.9375rem] font-medium transition-colors has-checked:border-brand-black has-checked:bg-brand-black has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={topics.includes(value)}
                    onChange={(e) => save({ topics: e.target.checked ? [...topics, value] : topics.filter((t) => t !== value) })}
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor={`${titleId}-note`} className={SECTION_TITLE}>
              Anything to add?
            </label>
            <div className="rounded-xl border border-input bg-white focus-within:border-foreground">
              <textarea
                id={`${titleId}-note`}
                rows={2}
                maxLength={MESSAGE_MAX}
                value={note}
                onChange={(e) => save({ note: e.target.value })}
                placeholder={feedbackSide(rating) === "low" ? "What happened?" : "What made it good?"}
                className="field-sizing-content block max-h-60 min-h-20 w-full resize-none bg-transparent px-4 pt-3 text-base outline-none placeholder:text-muted-foreground"
              />
              <div className="px-2 pb-2">
                {photo ? (
                  <div className="flex items-center gap-3 rounded-xl bg-muted p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element -- local preview (blob: URL) */}
                    <img src={photo.url} alt="Your photo" className="size-14 shrink-0 rounded-xl object-cover" />
                    <p className="min-w-0 flex-1 text-[0.9375rem] font-semibold">Photo added</p>
                    <button
                      type="button"
                      onClick={() => setPhoto(null)}
                      aria-label="Remove photo"
                      className="pressable grid size-11 shrink-0 place-items-center rounded-full"
                    >
                      <XIcon className="size-5" aria-hidden />
                    </button>
                  </div>
                ) : (
                  <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full px-3 text-[0.8125rem] font-medium transition-colors hover:bg-muted has-focus-visible:outline-2 has-focus-visible:outline-ring">
                    {photoBusy ? <Loader2Icon className="size-5 animate-spin" aria-hidden /> : <CameraIcon className="size-5" aria-hidden />}
                    {photoBusy ? "Preparing photo…" : "Add a photo"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={photoBusy}
                      onChange={(e) => void onPhotoChosen(e.currentTarget)}
                      className="sr-only"
                    />
                  </label>
                )}
                {photoError ? (
                  <p role="alert" className="px-3 pb-1 text-[0.8125rem] text-destructive">
                    {photoError}
                  </p>
                ) : null}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border bg-white px-4">
            <label className="flex cursor-pointer items-center justify-between gap-4 py-3">
              <span>
                <span className="block text-[0.9375rem] leading-5 font-semibold">Reply to me later</span>
                <span className="block text-[0.8125rem] text-muted-foreground">Leave your name and number</span>
              </span>
              <input
                type="checkbox"
                role="switch"
                checked={reply}
                onChange={(e) => setReply(e.target.checked)}
                className="relative h-7 w-12 shrink-0 cursor-pointer appearance-none rounded-full bg-input transition-colors after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:transition-transform checked:bg-brand-black checked:after:translate-x-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              />
            </label>
            {reply ? (
              <div className="flex flex-col gap-4 pt-1 pb-4">
                <label className="flex flex-col gap-2 text-[0.9375rem] font-semibold">
                  Name
                  <input name="contactName" type="text" autoComplete="name" maxLength={80} autoFocus className={FIELD} />
                </label>
                <label className="flex flex-col gap-2 text-[0.9375rem] font-semibold">
                  Mobile number
                  <input
                    ref={phoneInput}
                    name="contactPhone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    maxLength={20}
                    placeholder="0300 1234567"
                    aria-required
                    aria-invalid={phoneError ? true : undefined}
                    aria-describedby={phoneError ? phoneErrorId : undefined}
                    onChange={() => setPhoneError(null)}
                    className={FIELD}
                  />
                </label>
                {phoneError ? (
                  <p id={phoneErrorId} role="alert" className="-mt-2 text-[0.8125rem] text-destructive">
                    {phoneError}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>

          <Honeypot />
          <Turnstile className="flex justify-center" />
          <div className="sticky bottom-0 z-10 -mx-5 flex flex-col gap-2 border-t bg-background px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <FormError message={formError} />
            <button type="submit" disabled={pending || photoBusy} className={cn(BUTTON, "bg-brand-lime text-brand-black hover:bg-brand-lime-strong")}>
              {pending ? <Loader2Icon className="size-5 animate-spin" aria-hidden /> : null}
              {pending ? "Sending…" : formError ? "Try again" : "Send feedback"}
            </button>
            <p className="text-center text-[0.8125rem] leading-[1.125rem] text-balance text-muted-foreground">
              {reply ? "Sent with your name and number." : "Sent without your name."} Your rating counts toward the average guests see.
            </p>
          </div>
        </div>
      ) : null}
    </form>
  )
}

/** The sheet is anchored to the bottom: slide it up to its new height instead of jumping. */
function growSmoothly(form: HTMLElement | null) {
  const sheet = form?.closest<HTMLElement>('[data-slot="sheet-content"]')
  if (!sheet || window.matchMedia("(prefers-reduced-motion: reduce), (min-width: 768px)").matches) return
  const before = sheet.getBoundingClientRect().top
  requestAnimationFrame(() => {
    const grew = before - sheet.getBoundingClientRect().top
    if (grew > 0) {
      sheet.animate([{ transform: `translateY(${grew}px)` }, { transform: "none" }], { duration: 380, easing: "cubic-bezier(.2, 0, 0, 1)" })
    }
  })
}

/**
 * Five radio buttons on one track: tap one, use the arrow keys, or slide. While sliding Mooko changes
 * under the finger; the rating is set on letting go.
 */
function RatingSlider({
  labelledBy,
  rating,
  onRate,
  onSlide,
}: {
  labelledBy: string
  rating: Rating
  onRate: (rating: Exclude<Rating, 0>) => void
  /** 1 to 5, with everything in between. */
  onSlide: (at: number) => void
}) {
  const name = useId()
  /** Where the finger is, 0 to 4; null when nothing is being slid. */
  const [at, setAt] = useState<number | null>(null)
  const drag = useRef<{ id: number; x: number; on: boolean } | null>(null)
  const droppedAt = useRef(-1000)

  function onMove(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    if (!d.on) {
      if (Math.abs(e.clientX - d.x) < 6) return
      d.on = true
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    const box = e.currentTarget.getBoundingClientRect()
    const next = Math.max(0, Math.min(4, ((e.clientX - box.left - 4) / (box.width - 8)) * 5 - 0.5))
    if (Math.round(next) !== Math.round(at ?? -1)) navigator.vibrate?.(8) // a light tick on Android
    setAt(next)
    onSlide(next + 1)
  }

  function onDrop(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drag.current = null
    if (!d.on) return
    droppedAt.current = e.timeStamp
    if (at !== null) onRate((Math.round(at) + 1) as Exclude<Rating, 0>)
    setAt(null)
  }

  const shown = at ?? rating - 1
  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      data-no-drag
      className="relative grid touch-pan-y grid-cols-5 rounded-full bg-white/10 p-1 select-none"
      onPointerDown={(e) => {
        if (e.isPrimary && e.button === 0) drag.current = { id: e.pointerId, x: e.clientX, on: false }
      }}
      onPointerMove={onMove}
      onPointerUp={onDrop}
      onPointerCancel={onDrop}
      // The click that follows a slide must not pick another rating.
      onClickCapture={(e) => {
        if (e.timeStamp - droppedAt.current < 50) e.preventDefault()
      }}
    >
      {/* A lime copy of the labels, clipped to one stop, so the text stays readable mid-slide. */}
      <div
        aria-hidden
        style={{ "--p": Math.max(0, shown) } as CSSProperties}
        className={cn(
          "pointer-events-none absolute inset-1 z-10 grid grid-cols-5 items-center bg-brand-lime text-center text-[0.8125rem] font-semibold text-brand-black [clip-path:inset(0_calc((4-var(--p))*20%)_0_calc(var(--p)*20%)_round_999px)] motion-reduce:transition-none",
          shown < 0 && "opacity-0",
          at === null
            ? "[transition:clip-path_.35s_cubic-bezier(.3,1.3,.5,1),opacity_.15s]"
            : "[transition:opacity_.15s]",
        )}
      >
        {RATING_LABELS.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
      {RATING_LABELS.map((label, i) => (
        <label
          key={label}
          className="relative flex h-12 cursor-pointer items-center justify-center rounded-full text-[0.8125rem] font-semibold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-lime"
        >
          <input
            type="radio"
            name={name}
            value={i + 1}
            checked={rating === i + 1}
            onChange={() => onRate((i + 1) as Exclude<Rating, 0>)}
            className="sr-only"
          />
          {label}
        </label>
      ))}
    </div>
  )
}

function Thanks({
  restaurantSlug,
  restaurantName,
  googleReviewUrl,
  onDone,
  sent,
  onAgain,
}: FeedbackFormProps & { sent: Sent; onAgain: () => void }) {
  const title = useRef<HTMLHeadingElement>(null)
  const mascot = useRef<MascotHandle>(null)
  const mood = sent.rating > 3 ? 5 : 4

  useEffect(() => {
    title.current?.focus()
    mascot.current?.feel(mood)
    mascot.current?.react(mood)
  }, [mood])

  let done: ReactNode
  if (onDone) {
    done = (
      <button type="button" onClick={onDone} className={cn(BUTTON, "bg-brand-black text-white")}>
        Done
      </button>
    )
  } else {
    done = (
      <Link href={`/b/${restaurantSlug}`} className={cn(BUTTON, "bg-brand-black text-white")}>
        Back to {restaurantName}
      </Link>
    )
  }

  return (
    <div className="flex flex-col items-center gap-4 p-5 pt-8 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center">
      <div className="relative">
        <Mascot ref={mascot} line="light" />
        <span className="pop absolute right-1 bottom-0 grid size-8 place-items-center rounded-full bg-brand-black text-brand-lime ring-4 ring-background">
          <CheckIcon className="size-4" aria-hidden />
        </span>
      </div>
      <div className="min-w-0 max-w-full">
        <h2 ref={title} tabIndex={-1} className="font-heading text-[1.375rem] leading-7 font-bold tracking-tight break-words outline-none">
          {sent.name ? `Thanks, ${sent.name.split(/\s+/)[0]}` : "Thanks for telling us"}
        </h2>
        <p className="mt-1 text-[0.9375rem] leading-[1.375rem] text-balance text-muted-foreground">
          {sent.phone
            ? `${restaurantName} can reply to you on ${formatPhoneForDisplay(sent.phone)}.`
            : `Your feedback went privately to ${restaurantName}.`}
        </p>
      </div>
      {done}
      {googleReviewUrl ? (
        <a
          href={googleReviewUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-track="review_click"
          className={cn(BUTTON, "border border-input hover:bg-muted")}
        >
          Review us on Google
          <ExternalLinkIcon className="size-4" aria-hidden />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      ) : null}
      <button
        type="button"
        onClick={onAgain}
        className="h-11 px-3 text-[0.8125rem] font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
      >
        Send another
      </button>
    </div>
  )
}
