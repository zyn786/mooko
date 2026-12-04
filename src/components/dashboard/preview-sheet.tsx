"use client"

import { SmartphoneIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { PreviewFrame, ShareCard, type PreviewPage } from "./preview-frame"

/**
 * Below 1280px the side panel doesn't fit: a "Preview" button opens the same preview in a
 * full-height bottom sheet. The frame only mounts while the sheet is open.
 */
export function PreviewSheet({
  slug,
  version,
  url,
  qrDataUrl,
  page,
}: {
  page: PreviewPage
  slug: string
  version?: string
  url: string
  qrDataUrl: string
}) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button type="button" variant="outline" className="min-h-11 rounded-full bg-white px-4 xl:hidden">
          <SmartphoneIcon aria-hidden />
          Preview
        </Button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="h-[calc(100dvh-3rem)] gap-0 overflow-hidden rounded-t-3xl p-0 pb-[env(safe-area-inset-bottom)]"
      >
        <SheetHeader className="border-b px-4 pt-7 pb-3">
          <SheetTitle>Live preview</SheetTitle>
          <SheetDescription className="sr-only">Your public page as guests see it on a phone.</SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 py-4">
          {/* Reserve: sheet top gap (48) + handle + header + paddings, so the phone fits without scrolling. */}
          <PreviewFrame slug={slug} version={version} reserve={176} page={page} />
          <ShareCard url={url} qrDataUrl={qrDataUrl} fileName={`mooko-${slug}-qr.png`} />
        </div>
      </SheetContent>
    </Sheet>
  )
}
