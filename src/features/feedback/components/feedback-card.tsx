"use client"

import { useTransition } from "react"
import { ArchiveIcon, CheckIcon, MailIcon, PhoneIcon, RotateCcwIcon, StarIcon, UserIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { formatPhoneForDisplay } from "@/lib/phone"
import { setFeedbackStatus } from "../actions"
import type { FeedbackEntry } from "../queries"
import type { FeedbackStatus } from "../schemas"

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Karachi",
})

function Stars({ value, label }: { value: number; label: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${label}: ${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <StarIcon
          key={n}
          aria-hidden
          className={cn(
            "size-4",
            n <= value ? "fill-brand-lime stroke-brand-black" : "fill-transparent stroke-muted-foreground/50",
          )}
        />
      ))}
    </span>
  )
}

export function FeedbackCard({
  restaurantId,
  entry,
  readOnly = false,
}: {
  restaurantId: string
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

  return (
    <Card className={cn(entry.status === "new" && "border-brand-black", entry.status === "archived" && "opacity-75")}>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Stars value={entry.overall} label="Overall" />
            <span className="font-semibold">{entry.overall}/5</span>
            {entry.status === "new" ? <Badge>New</Badge> : null}
            {entry.status === "archived" ? <Badge variant="outline">Archived</Badge> : null}
          </div>
          <time className="text-sm text-muted-foreground" dateTime={entry.createdAt}>
            {dateFormat.format(new Date(entry.createdAt))}
          </time>
        </div>

        {sub.length ? (
          <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
            {sub.map(([label, value]) => (
              <div key={label} className="flex items-center gap-1.5">
                <dt className="text-muted-foreground">{label}</dt>
                <dd>
                  <Stars value={value} label={label} />
                </dd>
              </div>
            ))}
          </dl>
        ) : null}

        {entry.message ? (
          <p className="rounded-xl bg-muted/60 p-3 whitespace-pre-line break-words">{entry.message}</p>
        ) : (
          <p className="text-sm text-muted-foreground italic">No message.</p>
        )}

        {!readOnly && (entry.contactName || entry.contactEmail || entry.contactPhone) ? (
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {entry.contactName ? (
              <li className="flex items-center gap-1.5">
                <UserIcon className="size-4 text-muted-foreground" aria-hidden />
                {entry.contactName}
              </li>
            ) : null}
            {entry.contactEmail ? (
              <li className="flex min-w-0 items-center gap-1.5">
                <MailIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <a
                  href={`mailto:${entry.contactEmail}`}
                  className="relative hit-target break-all underline-offset-4 hover:underline"
                >
                  {entry.contactEmail}
                </a>
              </li>
            ) : null}
            {entry.contactPhone ? (
              <li className="flex items-center gap-1.5">
                <PhoneIcon className="size-4 text-muted-foreground" aria-hidden />
                <a href={`tel:${entry.contactPhone}`} className="underline-offset-4 hover:underline">
                  {formatPhoneForDisplay(entry.contactPhone)}
                </a>
              </li>
            ) : null}
          </ul>
        ) : null}

        {readOnly ? null : (
          <div className="flex flex-wrap gap-2 border-t pt-3">
            {entry.status === "new" ? (
              <Button className="min-h-11" disabled={pending} onClick={() => setStatus("reviewed")}>
                <CheckIcon aria-hidden /> Mark reviewed
              </Button>
            ) : null}
            {entry.status !== "archived" ? (
              <Button variant="outline" className="min-h-11 bg-white" disabled={pending} onClick={() => setStatus("archived")}>
                <ArchiveIcon aria-hidden /> Archive
              </Button>
            ) : null}
            {entry.status !== "new" ? (
              <Button variant="ghost" className="min-h-11" disabled={pending} onClick={() => setStatus("new")}>
                <RotateCcwIcon aria-hidden /> Mark as new
              </Button>
            ) : null}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
