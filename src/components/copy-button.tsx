"use client"

import { useState } from "react"
import { CheckIcon, CopyIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { StableText } from "@/components/ui/stable-text"

export function CopyButton({
  value,
  label = "Copy",
  className,
  iconOnly = false,
}: {
  value: string
  label?: string
  className?: string
  /** Square icon button; `label` stays the accessible name. */
  iconOnly?: boolean
}) {
  const [copied, setCopied] = useState(false)
  return (
    <Button
      type="button"
      variant="outline"
      size={iconOnly ? "icon" : undefined}
      aria-label={iconOnly ? (copied ? "Copied" : label) : undefined}
      title={iconOnly ? label : undefined}
      className={className ?? (iconOnly ? "size-9 shrink-0 bg-white" : "h-11 bg-white")}
      onClick={async () => {
        await navigator.clipboard.writeText(value)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      }}
    >
      {copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
      {iconOnly ? null : <StableText value={copied ? "Copied" : label} options={[label, "Copied"]} />}
    </Button>
  )
}
