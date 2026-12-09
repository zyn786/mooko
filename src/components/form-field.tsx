import type { ReactNode } from "react"
import { CircleAlertIcon } from "lucide-react"
import { Label } from "@/components/ui/label"

/**
 * Label + control + hint/error, wired for screen readers via ids.
 * Phones: label 15px medium, hint 13px, error 14px destructive with an icon.
 */
export function FormField({
  id,
  label,
  hint,
  hintClassName,
  error,
  className,
  children,
}: {
  id: string
  label: ReactNode
  hint?: ReactNode
  /** E.g. `max-sm:sr-only`: the hint stays in aria-describedby but takes no room on phones. */
  hintClassName?: string
  error?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={className ? `space-y-2 ${className}` : "space-y-2"}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="flex items-start gap-1.5 text-[0.875rem] leading-snug text-destructive">
          <CircleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className={hintClassName ? `text-xs text-muted-foreground ${hintClassName}` : "text-xs text-muted-foreground"}>
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export function describedBy(id: string, error?: string, hint?: unknown) {
  if (error) return `${id}-error`
  if (hint) return `${id}-hint`
  return undefined
}
