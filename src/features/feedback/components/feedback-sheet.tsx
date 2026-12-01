"use client"

import { useState } from "react"
import { MessageSquareHeartIcon } from "lucide-react"
import { ActionTile } from "@/features/public-page/components/action-tile"
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { FeedbackForm } from "./feedback-form"

/**
 * Feedback as a bottom sheet over the restaurant page (same feel as Wi-Fi).
 * /feedback/[slug] still exists for direct links, QR codes and no-JS.
 */
export function FeedbackSheet(props: {
  restaurantId: string
  restaurantSlug: string
  restaurantName: string
  googleReviewUrl: string | null
}) {
  const [open, setOpen] = useState(false)
  // New form state each time the sheet opens (after a sent feedback, too).
  const [session, setSession] = useState(0)

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) setSession((n) => n + 1)
      }}
    >
      <SheetTrigger asChild>
        <ActionTile icon={<MessageSquareHeartIcon aria-hidden />} label="Feedback" hint="Share privately" />
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="safe-pb mx-auto max-h-[92dvh] max-w-lg gap-0 overflow-y-auto overscroll-contain border-0 bg-background"
      >
        <div aria-hidden className="mx-auto mt-3 h-1 w-9 shrink-0 rounded-full bg-black/10" />
        <SheetTitle className="sr-only">Feedback for {props.restaurantName}</SheetTitle>
        <SheetDescription className="sr-only">Rate your visit. Comments go privately to the restaurant.</SheetDescription>
        <div className="px-4 pt-3 pb-6 sm:px-6">
          <FeedbackForm key={session} {...props} headingLevel="h2" onDone={() => setOpen(false)} />
        </div>
      </SheetContent>
    </Sheet>
  )
}
