"use client"

import { useRef, type ReactNode } from "react"
import { XIcon } from "lucide-react"
import { cn } from "cn"
import { Sheet, SheetClose, SheetContent, SheetTitle } from "@/components/ui/sheet"

/** The guest page's modals (Wi-Fi, feedback): a bottom sheet on phones, centred from 768px. */
export function GuestSheet({
  open,
  onOpenChange,
  title,
  className,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Read out by screen readers; the visible heading is part of the content. */
  title: string
  className?: string
  children: ReactNode
}) {
  const content = useRef<HTMLDivElement>(null)
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        aria-describedby={undefined}
        // Start at the top of the sheet, not on its first button.
        onOpenAutoFocus={(e) => {
          e.preventDefault()
          content.current?.focus()
        }}
        className={cn(
          "mx-auto block max-h-[94dvh] max-w-md overflow-x-hidden overflow-y-auto overscroll-contain rounded-t-3xl border-0 p-0 md:top-1/2 md:bottom-auto md:-translate-y-1/2 md:rounded-3xl",
          className,
        )}
      >
        <div ref={content} tabIndex={-1} className="outline-none">
          <SheetTitle className="sr-only">{title}</SheetTitle>
          <div aria-hidden className="absolute top-2.5 left-1/2 z-20 h-1 w-10 -translate-x-1/2 rounded-full bg-white/30 md:hidden" />
          <div className="sticky top-0 z-20 flex h-0 justify-end">
            <SheetClose className="pressable mt-3 mr-3 grid size-11 shrink-0 place-items-center rounded-full bg-[#363634] text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-lime">
              <XIcon className="size-5" aria-hidden />
              <span className="sr-only">Close</span>
            </SheetClose>
          </div>
          {children}
        </div>
      </SheetContent>
    </Sheet>
  )
}
