"use client"

import { useEffect, useState, type ReactNode } from "react"
import { MapPinIcon, MessageSquareHeartIcon, StarIcon, WifiIcon } from "lucide-react"
import { cn } from "cn"
import { FeedbackForm } from "@/features/feedback/components/feedback-form"
import { GuestSheet } from "./guest-sheet"
import { WifiSheet } from "./wifi-sheet"

const TILE =
  "pressable flex min-h-22 min-w-0 flex-col items-center gap-1.5 rounded-2xl border bg-white px-1 py-3 text-center text-[0.75rem] leading-4 font-medium transition-colors hover:border-input focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

function TileBody({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <>
      <span aria-hidden className="grid size-10 place-items-center rounded-full bg-muted [&_svg]:size-5">
        {icon}
      </span>
      {label}
    </>
  )
}

/**
 * Wi-Fi, Directions, Feedback, Review: always in this order, and one the café doesn't use is left
 * out. Wi-Fi and Feedback open over the page; `#wifi` and `#feedback` in the address open them too.
 */
export function QuickActions({
  restaurantId,
  restaurantSlug,
  restaurantName,
  wifi,
  feedback,
  directionsUrl,
  reviewUrl,
  menuHref,
  cardHref,
  className,
}: {
  restaurantId: string
  restaurantSlug: string
  restaurantName: string
  wifi: boolean
  feedback: boolean
  directionsUrl: string | null
  reviewUrl: string | null
  menuHref: string | null
  cardHref: string | null
  className?: string
}) {
  const [sheet, setSheet] = useState<"wifi" | "feedback" | null>(null)
  const change = (name: "wifi" | "feedback") => (open: boolean) => setSheet(open ? name : null)

  useEffect(() => {
    const { hash } = window.location
    const wanted = hash === "#wifi" && wifi ? "wifi" : hash === "#feedback" && feedback ? "feedback" : null
    if (!wanted) return
    const frame = requestAnimationFrame(() => setSheet(wanted))
    return () => cancelAnimationFrame(frame)
  }, [wifi, feedback])

  const count = [wifi, directionsUrl, feedback, reviewUrl].filter(Boolean).length
  if (!count) return null

  return (
    <nav aria-label="Quick actions" className={cn("grid gap-2", className)} style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}>
      {wifi ? (
        <button type="button" aria-haspopup="dialog" onClick={() => setSheet("wifi")} className={TILE}>
          <TileBody icon={<WifiIcon />} label="Wi-Fi" />
        </button>
      ) : null}
      {directionsUrl ? (
        <a href={directionsUrl} target="_blank" rel="noopener noreferrer" data-track="directions_click" className={TILE}>
          <TileBody icon={<MapPinIcon />} label="Directions" />
        </a>
      ) : null}
      {feedback ? (
        <button type="button" aria-haspopup="dialog" onClick={() => setSheet("feedback")} className={TILE}>
          <TileBody icon={<MessageSquareHeartIcon />} label="Feedback" />
        </button>
      ) : null}
      {reviewUrl ? (
        <a href={reviewUrl} target="_blank" rel="noopener noreferrer" data-track="review_click" className={TILE}>
          <TileBody icon={<StarIcon />} label="Review" />
        </a>
      ) : null}

      {wifi ? (
        <WifiSheet
          open={sheet === "wifi"}
          onOpenChange={change("wifi")}
          restaurantId={restaurantId}
          menuHref={menuHref}
          cardHref={cardHref}
          onReport={feedback ? () => setSheet("feedback") : null}
        />
      ) : null}
      {feedback ? (
        <GuestSheet open={sheet === "feedback"} onOpenChange={change("feedback")} title="Feedback">
          <FeedbackForm
            restaurantId={restaurantId}
            restaurantSlug={restaurantSlug}
            restaurantName={restaurantName}
            googleReviewUrl={reviewUrl}
            headingLevel="h2"
            onDone={() => setSheet(null)}
          />
        </GuestSheet>
      ) : null}
    </nav>
  )
}
