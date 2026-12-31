"use client"

import * as React from "react"
import { cn } from "cn"
import { XIcon } from "lucide-react"
import { Dialog as DialogPrimitive } from "radix-ui"

import { Button } from "@/components/ui/button"
import { useReturnFocus } from "@/components/ui/use-return-focus"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

/** Lets Cancel buttons inside a dialog go through the "Discard changes?" check. */
const CloseContext = React.createContext<(() => void) | null>(null)

function Dialog({ ...props }: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogTrigger({ ...props }: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogPortal({ ...props }: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function DialogClose({ ...props }: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

function DialogOverlay({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 z-50 bg-black/35 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 sm:bg-black/50",
        className,
      )}
      {...props}
    />
  )
}

/**
 * Phones (< 640px): an iOS page sheet. It slides up from the bottom, stops 12px below the
 * safe area so the screen behind stays visible, has 24px top corners, a grab handle and a
 * Cancel button top-left (the title is centred by DialogHeader). From 640px: the centred dialog.
 *
 * `dirty`: when true, Cancel, Escape and tapping outside ask "Discard changes?" first.
 * `phoneCancel={false}`: the dialog puts its own Cancel (a DialogCancel) in its header instead.
 * `onDirtyClose`: called instead of the "Discard changes?" pop-up when closing a dirty dialog; return
 * true when the dialog asked itself (e.g. a confirm bar in its footer), false to use the pop-up.
 */
function DialogContent({
  className,
  children,
  showCloseButton = true,
  phoneCancel = true,
  dirty = false,
  onDirtyClose,
  onEscapeKeyDown,
  onInteractOutside,
  onOpenAutoFocus,
  onCloseAutoFocus,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean
  phoneCancel?: boolean
  dirty?: boolean
  onDirtyClose?: () => boolean
}) {
  const closeRef = React.useRef<HTMLButtonElement>(null)
  const returnFocus = useReturnFocus({ onOpenAutoFocus, onCloseAutoFocus })
  const [confirming, setConfirming] = React.useState(false)
  const confirmDiscard = React.useCallback(() => {
    if (!onDirtyClose?.()) setConfirming(true)
  }, [onDirtyClose])
  const requestClose = React.useCallback(() => {
    if (dirty) confirmDiscard()
    else closeRef.current?.click()
  }, [dirty, confirmDiscard])

  return (
    <DialogPortal data-slot="dialog-portal">
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        onEscapeKeyDown={(e) => {
          onEscapeKeyDown?.(e)
          if (!e.defaultPrevented && dirty) {
            e.preventDefault()
            confirmDiscard()
          }
        }}
        onInteractOutside={(e) => {
          onInteractOutside?.(e)
          if (!e.defaultPrevented && dirty) {
            e.preventDefault()
            confirmDiscard()
          }
        }}
        className={cn(
          "fixed z-50 grid w-full gap-4 border bg-background p-6 shadow-lg outline-none",
          // Phones: page sheet.
          "inset-x-0 bottom-0 max-h-[calc(100dvh-0.75rem-env(safe-area-inset-top))] overflow-y-auto overscroll-contain rounded-t-3xl border-x-0 border-b-0 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] data-[state=open]:ease-(--ease-enter) data-[state=closed]:ease-(--ease-exit) data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=closed]:duration-150 data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom data-[state=open]:duration-220",
          // 640px+: centred dialog.
          "sm:inset-x-auto sm:top-[50%] sm:bottom-auto sm:left-[50%] sm:max-h-[90dvh] sm:max-w-lg sm:translate-x-[-50%] sm:translate-y-[-50%] sm:rounded-2xl sm:border sm:pt-6 sm:pb-6 sm:data-[state=open]:duration-220 sm:data-[state=closed]:duration-150 sm:data-[state=closed]:slide-out-to-bottom-0 sm:data-[state=closed]:fade-out-0 sm:data-[state=closed]:zoom-out-95 sm:data-[state=open]:slide-in-from-bottom-0 sm:data-[state=open]:fade-in-0 sm:data-[state=open]:zoom-in-95",
          className,
        )}
        {...returnFocus}
        {...props}
      >
        <span aria-hidden data-sheet-handle className="absolute top-2 left-1/2 z-30 h-1.5 w-9 -translate-x-1/2 rounded-full bg-black/15 sm:hidden" />
        <CloseContext.Provider value={requestClose}>{children}</CloseContext.Provider>
        {/* Programmatic close target (after "Discard"). */}
        <DialogPrimitive.Close ref={closeRef} tabIndex={-1} aria-hidden className="hidden" />
        {showCloseButton && (
          <>
            {phoneCancel ? (
            <button
              type="button"
              onClick={requestClose}
              className="pressable absolute top-3 left-2 inline-flex h-11 items-center rounded-xl px-3 text-base font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring sm:hidden"
            >
              Cancel
            </button>
            ) : null}
            <button
              type="button"
              onClick={requestClose}
              className="absolute top-4 right-4 rounded-xs opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none max-sm:hidden [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
            >
              <XIcon />
              <span className="sr-only">Close</span>
            </button>
          </>
        )}
        <AlertDialog open={confirming} onOpenChange={setConfirming}>
          <AlertDialogContent size="sm">
            <AlertDialogHeader>
              <AlertDialogTitle>Discard changes?</AlertDialogTitle>
              <AlertDialogDescription>What you typed here won&apos;t be saved.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep editing</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={() => {
                  setConfirming(false)
                  closeRef.current?.click()
                }}
              >
                Discard
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DialogPrimitive.Content>
    </DialogPortal>
  )
}

/** A Cancel/close button that honours the dialog's "Discard changes?" check. */
function DialogCancel({ onClick, ...props }: React.ComponentProps<typeof Button>) {
  const requestClose = React.useContext(CloseContext)
  return (
    <Button
      type="button"
      onClick={(e) => {
        onClick?.(e)
        if (!e.defaultPrevented) requestClose?.()
      }}
      {...props}
    />
  )
}

/** Phones: title centred between Cancel and an empty right slot. 640px+: left-aligned. */
function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="dialog-header" className={cn("flex flex-col gap-2 text-center sm:text-left", className)} {...props} />
}

/**
 * Phones: a sticky, frosted bottom bar (hairline on top) with full-width 48px buttons above the
 * safe area. 640px+: right-aligned buttons.
 */
function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
        "max-sm:sticky max-sm:bottom-0 max-sm:-mx-6 max-sm:-mb-[max(1.5rem,env(safe-area-inset-bottom))] max-sm:border-t max-sm:bg-background max-sm:px-6 max-sm:pt-3 max-sm:pb-[max(0.75rem,env(safe-area-inset-bottom))] max-sm:[&>[data-slot=button]]:h-12 max-sm:[&>[data-slot=button]]:w-full",
        className,
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogCancel variant="outline" className="max-sm:hidden">
          Close
        </DialogCancel>
      )}
    </div>
  )
}

function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("text-[1.0625rem] leading-snug font-semibold max-sm:px-20 max-sm:text-balance sm:text-lg sm:leading-none", className)}
      {...props}
    />
  )
}

function DialogDescription({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogCancel,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}
