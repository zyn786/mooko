"use client"

import { useId } from "react"
import { StarIcon } from "lucide-react"
import { cn } from "cn"

/**
 * Accessible star rating built on native radio inputs (keyboard + screen readers work
 * out of the box). `value` 0 = not rated.
 */
export function StarRating({
  name,
  label,
  value,
  onChange,
  required,
  size = "lg",
  error,
}: {
  name: string
  label: string
  value: number
  onChange: (value: number) => void
  required?: boolean
  size?: "lg" | "md"
  error?: string
}) {
  const id = useId()
  const words = ["Very bad", "Bad", "Okay", "Good", "Excellent"]
  return (
    <fieldset aria-describedby={error ? `${id}-error` : undefined}>
      <legend className="mb-2 text-sm font-medium">
        {label}
        {required ? <span className="text-destructive"> *</span> : <span className="text-muted-foreground"> (optional)</span>}
      </legend>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer">
            <input
              type="radio"
              name={name}
              value={n}
              checked={value === n}
              onChange={() => onChange(n)}
              className="peer sr-only"
              required={required && n === 1}
              aria-label={`${n} star${n > 1 ? "s" : ""} — ${words[n - 1]}`}
            />
            <span
              className={cn(
                "grid place-items-center rounded-lg transition-transform peer-focus-visible:ring-2 peer-focus-visible:ring-ring active:scale-90",
                size === "lg" ? "size-12" : "size-10",
              )}
            >
              <StarIcon
                aria-hidden
                className={cn(
                  size === "lg" ? "size-9" : "size-7",
                  n <= value ? "fill-brand-lime stroke-brand-black" : "fill-transparent stroke-muted-foreground",
                )}
              />
            </span>
          </label>
        ))}
        {value > 0 ? (
          <span className="ml-2 text-sm text-muted-foreground" aria-live="polite">
            {words[value - 1]}
          </span>
        ) : null}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </fieldset>
  )
}
