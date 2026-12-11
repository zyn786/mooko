import { cn } from "cn"

/**
 * Text that swaps (e.g. "Copy" → "Copied") without changing width: every option is laid out in
 * the same grid cell, only the current one is visible, so the box is always as wide as the
 * longest option and nothing next to it moves. Hidden options are aria-hidden.
 */
export function StableText({ value, options, className }: { value: string; options: string[]; className?: string }) {
  const all = [value, ...options.filter((o) => o !== value)]
  return (
    <span className={cn("inline-grid justify-items-center", className)}>
      {all.map((text, i) => (
        <span key={text} className={cn("col-start-1 row-start-1", i > 0 && "invisible")} aria-hidden={i > 0 || undefined}>
          {text}
        </span>
      ))}
    </span>
  )
}
