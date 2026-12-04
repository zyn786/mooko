"use client"

import { useId } from "react"
import { StarIcon } from "lucide-react"
import { cn } from "cn"

export const RATING_WORDS = ["Very poor", "Poor", "Average", "Good", "Excellent"] as const

/**
 * Accessible star rating built on native radio inputs (keyboard + screen readers work
 * out of the box). `value` 0 = not rated.
 * - "hero": large centred stars with a word badge (the overall rating card).
 * - "row": compact label-left / stars-right row (detail ratings).
 */
export function StarRating({
  name,
  label,
  value,
  onChange,
  required,
  variant = "row",
  error,
}: {
  name: string
  label: string
  value: number
  onChange: (value: number) => void
  required?: boolean
  variant?: "hero" | "row"
  error?: string
}) {
  const id = useId()
  const hero = variant === "hero"
  const stars = (
    <div className={cn("flex items-center", hero ? "justify-center gap-[min(0.375rem,1vw)]" : "gap-0.5")}>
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
            aria-label={`${n} star${n > 1 ? "s" : ""} – ${RATING_WORDS[n - 1]}`}
          />
          <span
            className={cn(
              "grid place-items-center rounded-full transition-transform duration-300 ease-(--ease-ios) peer-focus-visible:ring-2 peer-focus-visible:ring-ring active:scale-90 motion-reduce:transition-none",
              n === value && "scale-115",
              // Capped by viewport width so five stars fit even at 200% text size.
              hero ? "size-[min(3rem,14vw)]" : "size-9",
            )}
          >
            <StarIcon
              aria-hidden
              className={cn(
                "transition-[fill,stroke] duration-200",
                hero ? "size-[min(2.25rem,10.5vw)]" : "size-6",
                n <= value ? "fill-amber-400 stroke-amber-500" : "fill-transparent stroke-muted-foreground/60",
              )}
            />
          </span>
        </label>
      ))}
    </div>
  )

  if (hero) {
    return (
      <fieldset aria-describedby={error ? `${id}-error` : undefined} className="flex flex-col items-center">
        <legend className="sr-only">
          {label}
          {required ? " (required)" : ""}
        </legend>
        {stars}
        <p aria-live="polite" className="mt-3 min-h-7">
          {value > 0 ? (
            <span
              key={value}
              className="pop inline-flex items-center rounded-full bg-brand-lime px-3 py-1 text-xs font-semibold text-brand-black"
            >
              {RATING_WORDS[value - 1]}
            </span>
          ) : null}
        </p>
        {error ? (
          <p
            id={`${id}-error`}
            role="alert"
            className="mt-1 rounded-xl bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
          >
            {error}
          </p>
        ) : null}
      </fieldset>
    )
  }

  return (
    <fieldset className="flex items-center justify-between gap-3">
      <legend className="float-left text-sm font-medium">{label}</legend>
      {stars}
    </fieldset>
  )
}
