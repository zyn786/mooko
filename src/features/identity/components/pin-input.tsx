"use client"

import { describedBy } from "@/components/form-field"
import { Input } from "@/components/ui/input"

/** Owner-side PIN field: digits only, hidden from onlookers at the counter. */
export function PinInput({
  id,
  value,
  onChange,
  error,
  hasHint,
}: {
  id: string
  value: string
  onChange: (pin: string) => void
  error?: string
  hasHint?: boolean
}) {
  return (
    <Input
      id={id}
      type="password"
      inputMode="numeric"
      autoComplete="new-password"
      pattern="[0-9]{4}"
      maxLength={4}
      required
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 4))}
      className="h-12 w-32 font-mono text-lg tracking-[0.5em] sm:h-11"
      aria-invalid={error ? true : undefined}
      aria-describedby={describedBy(id, error, hasHint)}
    />
  )
}
