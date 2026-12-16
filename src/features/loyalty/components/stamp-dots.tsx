import { CheckIcon } from "lucide-react"
import { cn } from "cn"

/** A row of stamp circles: filled lime for collected stamps. Screen readers get the count once. */
export function StampDots({ stamps, total, className }: { stamps: number; total: number; className?: string }) {
  const filled = Math.min(stamps, total)
  return (
    <div className={cn("flex flex-wrap gap-2", className)} role="img" aria-label={`${filled} of ${total} stamps`}>
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={cn(
            "grid size-9 place-items-center rounded-full border",
            i < filled ? "border-brand-black bg-brand-lime text-brand-black" : "border-dashed border-input bg-white",
          )}
        >
          {i < filled ? <CheckIcon className="size-4" strokeWidth={3} aria-hidden /> : null}
        </span>
      ))}
    </div>
  )
}
