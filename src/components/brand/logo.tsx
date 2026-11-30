import { cn } from "cn"

/** Mooko wordmark: black text with a lime dot. Pure SVG/CSS, no image request. */
export function Logo({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 font-heading text-xl font-extrabold tracking-tight",
        inverted ? "text-white" : "text-brand-black",
        className,
      )}
    >
      <span aria-hidden className="size-2.5 rounded-full bg-brand-lime ring-2 ring-brand-black" />
      mooko
    </span>
  )
}
