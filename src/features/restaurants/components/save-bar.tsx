"use client"

import { Loader2Icon } from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"

/**
 * The profile tabs' sticky save bar (Details, Socials): "You have unsaved changes" / "All changes
 * saved", Discard and Save changes. Sits inside the form; the submit button submits it. It follows
 * the screen only while there is something to save; otherwise it rests at the end of the form.
 */
export function SaveBar({ dirty, pending, onDiscard }: { dirty: boolean; pending: boolean; onDiscard: () => void }) {
  return (
    <div
      className={cn(
        // Below lg, sit just above the fixed tab bar (3.5rem + its safe-area padding + border).
        (dirty || pending) && "sticky bottom-[calc(49px+max(0.25rem,env(safe-area-inset-bottom))+1px)] z-10 lg:bottom-4",
        "-mx-5 flex items-center gap-3 border-t border-brand-lime-strong/40 bg-brand-lime px-5 py-3 text-brand-black",
        "lg:mx-0 lg:rounded-2xl lg:border-0 lg:px-6 lg:shadow-[0_8px_30px_rgb(0_0_0/0.12)] lg:ring-1 lg:ring-brand-lime-strong/40",
      )}
    >
      <p className="hidden min-w-0 flex-1 text-sm sm:block" aria-live="polite">
        {dirty ? (
          <span className="font-medium">You have unsaved changes</span>
        ) : (
          <span className="text-brand-black/70">All changes saved</span>
        )}
      </p>
      {dirty ? (
        <Button type="button" variant="ghost" className="h-12" disabled={pending} onClick={onDiscard}>
          Discard
        </Button>
      ) : null}
      <Button type="submit" size="lg" className="h-12 flex-1 sm:flex-none" disabled={pending || !dirty}>
        {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
        Save changes
      </Button>
    </div>
  )
}
