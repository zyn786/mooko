import { cn } from "cn"

/**
 * iOS-style segmented control for 2–4 mutually exclusive options (filters, ranges).
 * Track: muted, rounded-xl, 4px inset. Selected segment: white with a soft shadow.
 * Segments are 44px tall on touch screens (hit-target rule), 40px from 1024px.
 * Callers render links (aria-current) or buttons (aria-pressed) inside the track.
 */
export const SEGMENTED_TRACK = "flex gap-1 rounded-xl bg-muted p-1"

export function segmentClass(active: boolean, className?: string) {
  return cn(
    "pressable inline-flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg px-2 text-[0.9375rem] font-semibold whitespace-nowrap transition-[background-color,color,box-shadow] duration-200 lg:min-h-10 lg:px-4 lg:text-sm",
    active
      ? "bg-white text-foreground shadow-[0_1px_3px_rgb(0_0_0/0.12),0_1px_1px_rgb(0_0_0/0.04)]"
      : "text-muted-foreground hover:text-foreground",
    className,
  )
}
