"use client"

import { useTransition } from "react"
import { ArchiveIcon, CheckIcon, MailIcon, MessageCircleIcon, PhoneIcon, RotateCcwIcon, StarIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { formatPhoneForDisplay } from "@/lib/phone"
import { setFeedbackStatus } from "../actions"
import { HIGHLIGHT_LABEL } from "../constants"
import type { FeedbackEntry } from "../queries"
import type { FeedbackStatus } from "../schemas"

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Karachi",
})

function Stars({ value, label, size = "size-4" }: { value: number; label: string; size?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${label}: ${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <StarIcon
          key={n}
          aria-hidden
          className={cn(size, n <= value ? "fill-amber-400 stroke-amber-500" : "fill-transparent stroke-muted-foreground/40")}
        />
      ))}
    </span>
  )
}

/**
 * Opens the owner's own WhatsApp with the reply started (Mooko sends nothing). wa.me wants digits
 * only, with the country code and no "+".
 */
function whatsappUrl(phone: string, guest: string | null, restaurant: string) {
  const hello = guest ? `Hi ${guest.trim().split(/\s+/)[0]}` : "Hi"
  const text = `${hello}, thank you for your feedback for ${restaurant}. `
  return `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`
}

export function FeedbackCard({
  restaurantId,
  restaurantName,
  entry,
  readOnly = false,
}: {
  restaurantId: string
  restaurantName: string
  entry: FeedbackEntry
  /** Staff: read the feedback only — no triage buttons, no guest contact details. */
  readOnly?: boolean
}) {
  const [pending, startTransition] = useTransition()

  function setStatus(status: FeedbackStatus) {
    startTransition(async () => {
      const result = await setFeedbackStatus({ restaurantId, id: entry.id, status })
      if (result.ok) toast.success(result.message ?? "Saved.")
      else toast.error(result.error)
    })
  }

  const sub = [
    ["Food", entry.food],
    ["Service", entry.service],
    // Older per-category rating (atmosphere_rating column); labelled like the guest form's "Vibe" chip.
    ["Vibe", entry.atmosphere],
  ].filter(([, v]) => v !== null) as [string, number][]
  const low = entry.overall <= 2
  const contact = !readOnly && (entry.contactEmail || entry.contactPhone)
  const subject = encodeURIComponent(`Your feedback for ${restaurantName}`)

  return (
    <Card
      className={cn(
        // Phones: a row inside the list's grouped card (like the guest menu), so no own border or radius.
        "gap-0 py-0 max-sm:rounded-none max-sm:border-0",
        low && entry.status !== "archived" && "border-l-4 border-l-red-400 max-sm:border-l-4",
        entry.status === "archived" && "opacity-75",
      )}
    >
      <CardContent className="flex flex-col p-0">
        <div className="min-w-0 px-4 pt-3.5 pb-3 max-sm:py-3">
          {/* Score left, status + time right: the two things an owner scans first. */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <span className="font-heading text-2xl leading-none font-bold tabular-nums">{entry.overall}</span>
              <div className="flex min-w-0 flex-col gap-0.5">
                <Stars value={entry.overall} label="Overall" />
                <span className="text-xs text-muted-foreground">out of 5</span>
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <time className="text-xs text-muted-foreground tabular-nums" dateTime={entry.createdAt}>
                {dateFormat.format(new Date(entry.createdAt))}
              </time>
              <div className="flex flex-wrap justify-end gap-1">
                {entry.status === "new" ? <Badge>New</Badge> : null}
                {low && entry.status !== "archived" ? (
                  <Badge variant="outline" className="border-red-200 bg-red-50 text-red-700">
                    Needs attention
                  </Badge>
                ) : null}
                {entry.status === "archived" ? <Badge variant="outline">Archived</Badge> : null}
              </div>
            </div>
          </div>

          {sub.length ? (
            <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
              {sub.map(([label, value]) => (
                <div key={label} className="flex items-center gap-1.5">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd>
                    <Stars value={value} label={label} size="size-3" />
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}

          {entry.highlights.length ? (
            <ul aria-label="What stood out" className="mt-2 flex flex-wrap gap-1.5">
              {entry.highlights.map((h) => (
                <li key={h} className="rounded-full bg-brand-black px-2.5 py-0.5 text-xs font-semibold text-brand-lime">
                  {HIGHLIGHT_LABEL[h]}
                </li>
              ))}
            </ul>
          ) : null}

          {entry.message ? <p className="mt-2 text-sm leading-relaxed whitespace-pre-line break-words">{entry.message}</p> : null}

          {entry.photoUrl && !readOnly ? (
            <a
              href={entry.photoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-block overflow-hidden rounded-xl border hover:opacity-90"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL */}
              <img src={entry.photoUrl} alt="Photo from the guest" className="h-24 w-32 object-cover" loading="lazy" />
              <span className="sr-only"> (opens full size in a new tab)</span>
            </a>
          ) : null}

        </div>

        {/* Footer: who left it, how to reply, and triage — one band so contact and actions read together. */}
        {readOnly ? null : (
          <div className="flex flex-col gap-2.5 border-t bg-muted/40 px-4 py-3">
            {contact ? (
              <div className="min-w-0 text-sm">
                {entry.contactName ? <p className="truncate font-semibold">{entry.contactName}</p> : null}
                <p className="text-xs break-all text-muted-foreground">
                  {[entry.contactPhone ? formatPhoneForDisplay(entry.contactPhone) : null, entry.contactEmail]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-1.5">
              {contact && entry.contactPhone ? (
                <>
                  <Button asChild size="sm" variant="outline" className="h-10 bg-white lg:h-9">
                    <a
                      href={whatsappUrl(entry.contactPhone, entry.contactName, restaurantName)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircleIcon aria-hidden /> Reply on WhatsApp
                    </a>
                  </Button>
                  <Button asChild size="sm" variant="outline" className="h-10 bg-white lg:h-9">
                    <a href={`tel:${entry.contactPhone}`} title={formatPhoneForDisplay(entry.contactPhone)}>
                      <PhoneIcon aria-hidden /> Call
                    </a>
                  </Button>
                </>
              ) : null}
              {contact && entry.contactEmail ? (
                <Button asChild size="sm" variant="outline" className="h-10 bg-white lg:h-9">
                  <a href={`mailto:${entry.contactEmail}?subject=${subject}`} title={entry.contactEmail}>
                    <MailIcon aria-hidden /> Email
                  </a>
                </Button>
              ) : null}

              {/* Triage sits at the far end so replying and status changes stay visually apart. */}
              <div className="ml-auto flex items-center gap-1.5">
                {entry.status === "new" ? (
                  <Button size="sm" className="h-10 lg:h-9" disabled={pending} onClick={() => setStatus("reviewed")}>
                    <CheckIcon aria-hidden /> Mark reviewed
                  </Button>
                ) : null}
                {entry.status !== "new" ? (
                  <Button size="sm" variant="ghost" className="h-10 lg:h-9" disabled={pending} onClick={() => setStatus("new")}>
                    <RotateCcwIcon aria-hidden /> Mark as new
                  </Button>
                ) : null}
                {entry.status !== "archived" ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="size-10 p-0 lg:size-9"
                    disabled={pending}
                    onClick={() => setStatus("archived")}
                    aria-label="Archive"
                    title="Archive"
                  >
                    <ArchiveIcon aria-hidden />
                  </Button>
                ) : null}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
