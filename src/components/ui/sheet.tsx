"use client"

import * as React from "react"
import { cn } from "cn"
import { XIcon } from "lucide-react"
import { Dialog as SheetPrimitive } from "radix-ui"
import { useReturnFocus } from "@/components/ui/use-return-focus"

/** Lets the content close the sheet (swipe-down) whether the caller controls `open` or not. */
const SheetCloseContext = React.createContext<(() => void) | null>(null)

function Sheet({ open: openProp, defaultOpen, onOpenChange, ...props }: React.ComponentProps<typeof SheetPrimitive.Root>) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen ?? false)
  const open = openProp ?? uncontrolledOpen
  const setOpen = React.useCallback(
    (next: boolean) => {
      if (openProp === undefined) setUncontrolledOpen(next)
      onOpenChange?.(next)
    },
    [openProp, onOpenChange],
  )
  const close = React.useCallback(() => setOpen(false), [setOpen])
  return (
    <SheetCloseContext.Provider value={close}>
      <SheetPrimitive.Root data-slot="sheet" open={open} onOpenChange={setOpen} {...props} />
    </SheetCloseContext.Provider>
  )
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
        "fixed inset-0 z-50 bg-black/35 data-[state=closed]:animate-out data-[state=closed]:duration-200 data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0",
        className,
      )}
      {...props}
    />
  )
}

/** Drag distance (share of sheet height) or release speed (px/ms) that dismisses. */
const DISMISS_RATIO = 0.25
const DISMISS_VELOCITY = 0.5
/** Movement before we decide between a vertical drag and anything else (scroll, horizontal swipe). */
const INTENT_PX = 6

/** True when something between the touch target and the sheet is scrolled down, so a downward
    drag should scroll it back up instead of moving the sheet. */
function scrolledAncestor(target: HTMLElement, root: HTMLElement) {
  for (let el: HTMLElement | null = target; el && el !== root.parentElement; el = el.parentElement) {
    if (el.scrollTop > 0) return true
  }
  return false
}

/**
 * Swipe-down-to-dismiss for bottom sheets (touch). The sheet follows the finger, the overlay fades
 * with it; release past a quarter of the height or with a flick closes, otherwise it springs back.
 * Text fields and `[data-no-drag]` areas never start a drag.
 */
function useSwipeToDismiss(enabled: boolean, onDismiss: (() => void) | null) {
  const overlayRef = React.useRef<HTMLDivElement | null>(null)
  const dismissRef = React.useRef(onDismiss)
  React.useEffect(() => {
    dismissRef.current = onDismiss
  }, [onDismiss])

  const contentRef = React.useCallback(
    (el: HTMLDivElement | null) => {
      if (!el || !enabled) return
      let startX = 0
      let startY = 0
      let lastY = 0
      let lastT = 0
      let velocity = 0
      let state: "idle" | "pending" | "dragging" | "ignored" = "idle"

      const setOffset = (y: number, animate: boolean) => {
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        const transition = animate && !reduced ? "420ms var(--ease-sheet)" : "none"
        el.style.transition = `transform ${transition}`
        el.style.transform = y ? `translate3d(0, ${y}px, 0)` : ""
        const overlay = overlayRef.current
        if (overlay) {
          overlay.style.transition = `opacity ${transition}`
          overlay.style.opacity = y ? String(Math.max(0, 1 - y / el.offsetHeight)) : ""
        }
      }

      const onStart = (e: TouchEvent) => {
        if (e.touches.length !== 1) return
        const target = e.target as HTMLElement
        if (target.closest("input, textarea, select, [contenteditable='true'], [data-no-drag]")) {
          state = "ignored"
          return
        }
        if (scrolledAncestor(target, el)) {
          state = "ignored"
          return
        }
        const t = e.touches[0]!
        startX = t.clientX
        startY = lastY = t.clientY
        lastT = e.timeStamp
        velocity = 0
        state = "pending"
      }

      const onMove = (e: TouchEvent) => {
        if (state === "idle" || state === "ignored") return
        const t = e.touches[0]!
        const dx = t.clientX - startX
        const dy = t.clientY - startY
        if (state === "pending") {
          if (Math.abs(dx) < INTENT_PX && Math.abs(dy) < INTENT_PX) return
          // Only a downward, mostly vertical drag moves the sheet; anything else scrolls as usual.
          state = dy > 0 && Math.abs(dy) > Math.abs(dx) ? "dragging" : "ignored"
          if (state === "ignored") return
          startY = t.clientY
        }
        e.preventDefault() // stop the content scrolling / page overscroll while dragging
        const dt = e.timeStamp - lastT
        if (dt > 0) velocity = (t.clientY - lastY) / dt
        lastY = t.clientY
        lastT = e.timeStamp
        setOffset(Math.max(0, t.clientY - startY), false)
      }

      const onEnd = () => {
        if (state !== "dragging") {
          state = "idle"
          return
        }
        state = "idle"
        const offset = lastY - startY
        if (offset > el.offsetHeight * DISMISS_RATIO || velocity > DISMISS_VELOCITY) {
          // Keep the current offset: the exit animation continues from here to off-screen.
          el.style.transition = "none"
          if (overlayRef.current) overlayRef.current.style.transition = "none"
          dismissRef.current?.()
        } else {
          setOffset(0, true)
        }
      }

      el.addEventListener("touchstart", onStart, { passive: true })
      el.addEventListener("touchmove", onMove, { passive: false })
      el.addEventListener("touchend", onEnd)
      el.addEventListener("touchcancel", onEnd)
      return () => {
        el.removeEventListener("touchstart", onStart)
        el.removeEventListener("touchmove", onMove)
        el.removeEventListener("touchend", onEnd)
        el.removeEventListener("touchcancel", onEnd)
      }
    },
    [enabled],
  )

  return { contentRef, overlayRef }
}

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  swipeToDismiss = true,
  onOpenAutoFocus,
  onCloseAutoFocus,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & {
  side?: "top" | "right" | "bottom" | "left"
  showCloseButton?: boolean
  /** Bottom sheets: built-in swipe-down. Pass false when the caller uses useSheetSwipe (sheet-mobile.ts);
      the caller's ref then reaches the content element. */
  swipeToDismiss?: boolean
}) {
  const close = React.useContext(SheetCloseContext)
  const returnFocus = useReturnFocus({ onOpenAutoFocus, onCloseAutoFocus })
  const builtInSwipe = side === "bottom" && swipeToDismiss
  const { contentRef, overlayRef } = useSwipeToDismiss(builtInSwipe, close)
  return (
    <SheetPortal>
      <SheetOverlay
        ref={overlayRef}
        className={cn(
          side === "bottom" &&
            "data-[state=closed]:duration-300 data-[state=closed]:ease-(--ease-sheet) data-[state=open]:duration-420 data-[state=open]:ease-(--ease-sheet)",
        )}
      />
      <SheetPrimitive.Content
        ref={builtInSwipe ? contentRef : undefined}
        data-slot="sheet-content"
        {...returnFocus}
        className={cn(
          "fixed z-50 flex flex-col gap-4 bg-background shadow-2xl data-[state=open]:ease-(--ease-enter) data-[state=closed]:ease-(--ease-exit) data-[state=closed]:animate-out data-[state=closed]:duration-150 data-[state=open]:animate-in data-[state=open]:duration-220",
          side === "right" &&
            "inset-y-0 right-0 h-full w-3/4 border-l data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right sm:max-w-sm",
          side === "left" &&
            "inset-y-0 left-0 h-full w-3/4 border-r data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left sm:max-w-sm",
          side === "top" &&
            "inset-x-0 top-0 h-auto border-b data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top",
          side === "bottom" &&
            "inset-x-0 bottom-0 h-auto rounded-t-3xl will-change-transform data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom data-[state=closed]:duration-300 data-[state=closed]:ease-(--ease-sheet) data-[state=open]:duration-420 data-[state=open]:ease-(--ease-sheet)",
          className,
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetPrimitive.Close className="pressable absolute top-3 right-3 z-10 grid size-11 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none">
            <span className="grid size-8 place-items-center rounded-full bg-white text-foreground/80 shadow-sm hover:bg-white">
              <XIcon className="size-4" />
            </span>
            <span className="sr-only">Close</span>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Content>
    </SheetPortal>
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
