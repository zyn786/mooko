"use client"

import { useState } from "react"
import { LockIcon, MessageSquareHeartIcon, MessageSquareTextIcon } from "lucide-react"
import { ActionTile } from "@/features/public-page/components/action-tile"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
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
        showCloseButton={false}
        className="safe-pb mx-auto max-h-[92dvh] max-w-lg gap-0 overflow-y-auto overscroll-contain rounded-t-3xl border-0"
      >
        <div aria-hidden className="mx-auto mt-3 h-1.5 w-12 shrink-0 rounded-full bg-black/10" />
        <SheetHeader className="flex-row items-center justify-between gap-3 px-4 pt-4 pb-3 text-left sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-black text-brand-lime">
              <MessageSquareTextIcon className="size-5" />
            </span>
            <div className="min-w-0">
              <SheetTitle className="truncate text-lg font-bold">Private feedback</SheetTitle>
              <SheetDescription className="truncate">Direct note to {props.restaurantName}</SheetDescription>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border bg-muted/50 px-2.5 py-1 text-xs font-semibold text-muted-foreground">
            <LockIcon className="size-3" aria-hidden /> Private
          </span>
        </SheetHeader>
        <div className="px-4 pb-6 sm:px-6">
          <FeedbackForm key={session} {...props} headingLevel="h2" onDone={() => setOpen(false)} />
        </div>
      </SheetContent>
    </Sheet>
  )
}
