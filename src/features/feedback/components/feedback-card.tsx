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

/** wa.me wants digits only, with the country code and no "+". */
const whatsappUrl = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "")}`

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
    ["Atmosphere", entry.atmosphere],
  ].filter(([, v]) => v !== null) as [string, number][]
  const low = entry.overall <= 2
  const contact = !readOnly && (entry.contactEmail || entry.contactPhone)
  const subject = encodeURIComponent(`Your feedback for ${restaurantName}`)

  return (
    <Card
      className={cn(
        "gap-0 py-0",
        low && entry.status !== "archived" && "border-l-4 border-l-red-400",
        entry.status === "archived" && "opacity-75",
      )}
    >
      <CardContent className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2.5 px-4 py-3.5 sm:gap-x-4">
        <div className="col-span-2 min-w-0 sm:col-span-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Stars value={entry.overall} label="Overall" />
            <span className="text-sm font-semibold tabular-nums">{entry.overall}/5</span>
            {entry.status === "new" ? <Badge>New</Badge> : null}
            {low && entry.status !== "archived" ? (
              <Badge variant="outline" className="border-red-200 bg-red-50 text-red-700">
                Needs attention
              </Badge>
            ) : null}
            {entry.status === "archived" ? <Badge variant="outline">Archived</Badge> : null}
            <time className="ml-auto text-xs text-muted-foreground tabular-nums" dateTime={entry.createdAt}>
              {dateFormat.format(new Date(entry.createdAt))}
            </time>
          </div>

          {sub.length ? (
            <dl className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs">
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

          {contact ? (
            <p className="mt-2 text-xs break-all text-muted-foreground">
              {[entry.contactName, entry.contactEmail, entry.contactPhone ? formatPhoneForDisplay(entry.contactPhone) : null]
                .filter(Boolean)
                .join(" · ")}
            </p>
          ) : null}
        </div>

        {/* Phones: reply buttons and status actions share one row. */}
        {contact ? (
          <div className="col-start-1 flex min-w-0 flex-wrap items-center gap-1.5">
            {entry.contactPhone ? (
              <>
                <Button asChild size="sm" variant="outline" className="h-10 bg-white lg:h-9">
                  <a href={whatsappUrl(entry.contactPhone)} target="_blank" rel="noopener noreferrer">
                    <MessageCircleIcon aria-hidden /> WhatsApp
                  </a>
                </Button>
                <Button asChild size="sm" variant="outline" className="h-10 bg-white lg:h-9">
                  <a href={`tel:${entry.contactPhone}`} title={formatPhoneForDisplay(entry.contactPhone)}>
                    <PhoneIcon aria-hidden /> Call
                  </a>
                </Button>
              </>
            ) : null}
            {entry.contactEmail ? (
              <Button asChild size="sm" variant="outline" className="h-10 bg-white lg:h-9">
                <a href={`mailto:${entry.contactEmail}?subject=${subject}`} title={entry.contactEmail}>
                  <MailIcon aria-hidden /> Email
                </a>
              </Button>
            ) : null}
          </div>
        ) : null}

        {readOnly ? null : (
          <div className="col-start-2 flex shrink-0 flex-wrap items-center justify-end gap-1.5 self-end sm:row-start-1 sm:self-start sm:pt-0.5">
            {entry.status === "new" ? (
              <Button size="sm" className="h-10 lg:h-9" disabled={pending} onClick={() => setStatus("reviewed")}>
                <CheckIcon aria-hidden /> Mark reviewed
              </Button>
            ) : null}
            {entry.status !== "archived" ? (
              <Button
                size="sm"
                variant="ghost"
                className="h-10 lg:h-9"
                disabled={pending}
                onClick={() => setStatus("archived")}
                aria-label="Archive"
                title="Archive"
              >
                <ArchiveIcon aria-hidden />
                <span className="sr-only">Archive</span>
              </Button>
            ) : null}
            {entry.status !== "new" ? (
              <Button size="sm" variant="ghost" className="h-10 lg:h-9" disabled={pending} onClick={() => setStatus("new")}>
                <RotateCcwIcon aria-hidden /> Mark as new
              </Button>
            ) : null}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
