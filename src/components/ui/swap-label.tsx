import type { ReactNode } from "react"
import { cn } from "cn"

/**
 * A button label that changes on click ("Copy" → "Copied", "Save" → "Saving…") without
 * changing the button's size: both versions sit in the same grid cell, so the box is always
 * as wide as the longer one, and only one is visible (the other is hidden from screen readers too).
 */
export function SwapLabel({ swapped, base, alt }: { swapped: boolean; base: ReactNode; alt: ReactNode }) {
  return (
    <span className="inline-grid place-items-center [grid-template-areas:'label']">
      <span className={cn("inline-flex items-center gap-2 [grid-area:label]", swapped && "invisible")}>{base}</span>
      <span className={cn("inline-flex items-center gap-2 [grid-area:label]", !swapped && "invisible")}>{alt}</span>
    </span>
  )
}
