"use client"

import * as React from "react"
import { cn } from "cn"
import { XIcon } from "lucide-react"
import { Dialog as SheetPrimitive } from "radix-ui"

function Sheet({ ...props }: React.ComponentProps<typeof SheetPrimitive.Root>) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger({ ...props }: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({ ...props }: React.ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetPortal({ ...props }: React.ComponentProps<typeof SheetPrimitive.Portal>) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />
}

function SheetOverlay({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Overlay>) {
  return (
    <SheetPrimitive.Overlay
      data-slot="sheet-overlay"
      className={cn(
        "fixed inset-0 z-50 bg-black/35 backdrop-blur-[3px] data-[state=closed]:animate-out data-[state=closed]:duration-200 data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0",
        className,
      )}
      {...props}
    />
  )
}

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & {
  side?: "top" | "right" | "bottom" | "left"
  /** Defaults: an X on side and top sheets; bottom sheets use a grab handle (swipe down) instead. */
  showCloseButton?: boolean
}) {
  const bottom = side === "bottom"
  const showX = showCloseButton ?? !bottom
  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        className={cn(
          "fixed z-50 flex flex-col gap-4 bg-background shadow-2xl ease-(--ease-ios) data-[state=closed]:animate-out data-[state=closed]:duration-250 data-[state=open]:animate-in data-[state=open]:duration-400",
          side === "right" &&
            "inset-y-0 right-0 h-full w-3/4 border-l data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right sm:max-w-sm",
          side === "left" &&
            "inset-y-0 left-0 h-full w-3/4 border-r data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left sm:max-w-sm",
          side === "top" &&
            "inset-x-0 top-0 h-auto border-b data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top",
          side === "bottom" &&
            "inset-x-0 bottom-0 h-auto rounded-t-[28px] data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom",
          className,
        )}
        {...props}
      >
        {bottom ? <GrabHandle /> : null}
        {children}
        {showX && (
          <SheetPrimitive.Close className="pressable absolute top-3 right-3 z-10 grid size-11 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none">
            <span className="grid size-8 place-items-center rounded-full bg-white/85 text-foreground/80 shadow-sm backdrop-blur hover:bg-white">
              <XIcon className="size-4" />
            </span>
            <span className="sr-only">Close</span>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Content>
    </SheetPortal>
  )
}

/** Distance (px) or flick speed (px/ms) that closes a bottom sheet. */
const CLOSE_DISTANCE = 110
const CLOSE_VELOCITY = 0.6

/**
 * Grab handle for bottom sheets: drag it down to close (or tap outside, or press Escape).
 * The sheet follows the finger; a short drag springs back. Screen-reader and keyboard users
 * get a visually hidden Close button.
 */
function GrabHandle() {
  const zoneRef = React.useRef<HTMLDivElement>(null)
  const closeRef = React.useRef<HTMLButtonElement>(null)
  const drag = React.useRef<{ y: number; t: number; dy: number } | null>(null)

  const sheet = () => zoneRef.current?.closest<HTMLElement>('[data-slot="sheet-content"]') ?? null

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    const el = sheet()
    if (!el) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { y: e.clientY, t: performance.now(), dy: 0 }
    el.style.transition = "none"
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = sheet()
    if (!drag.current || !el) return
    const dy = Math.max(0, e.clientY - drag.current.y)
    drag.current.dy = dy
    el.style.transform = `translateY(${dy}px)`
  }

  function onPointerEnd() {
    const el = sheet()
    const d = drag.current
    drag.current = null
    if (!el || !d) return
    const velocity = d.dy / Math.max(1, performance.now() - d.t)
    if (d.dy > CLOSE_DISTANCE || velocity > CLOSE_VELOCITY) {
      // The close animation starts from where the finger left the sheet.
      closeRef.current?.click()
      return
    }
    el.style.transition = "transform 250ms var(--ease-ios)"
    el.style.transform = ""
  }

  return (
    <>
      <div
        ref={zoneRef}
        aria-hidden
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        className="absolute inset-x-0 top-0 z-20 flex h-7 cursor-grab touch-none justify-center pt-2 active:cursor-grabbing"
      >
        <span className="h-1.5 w-10 rounded-full bg-black/25 ring-1 ring-white/60" />
      </div>
      <SheetPrimitive.Close
        ref={closeRef}
        className="sr-only focus-visible:not-sr-only focus-visible:absolute focus-visible:top-2 focus-visible:right-2 focus-visible:z-30 focus-visible:rounded-full focus-visible:bg-white focus-visible:px-3 focus-visible:py-2 focus-visible:text-sm focus-visible:font-semibold focus-visible:shadow"
      >
        Close
      </SheetPrimitive.Close>
    </>
  )
}
function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sheet-header" className={cn("flex flex-col gap-1.5 p-4", className)} {...props} />
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sheet-footer" className={cn("mt-auto flex flex-col gap-2 p-4", className)} {...props} />
}

function SheetTitle({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return <SheetPrimitive.Title data-slot="sheet-title" className={cn("font-semibold text-foreground", className)} {...props} />
}

function SheetDescription({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export { Sheet, SheetTrigger, SheetClose, SheetContent, SheetHeader, SheetFooter, SheetTitle, SheetDescription }
