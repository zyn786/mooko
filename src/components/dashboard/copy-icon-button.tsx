"use client"

import { useState } from "react"
import { CheckIcon, LinkIcon } from "lucide-react"
import { cn } from "cn"

/** Icon-only copy button; announces "Link copied" to screen readers. */
export function CopyIconButton({ value, label, className }: { value: string; label: string; className?: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      aria-label={label}
      title={copied ? "Link copied" : label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value)
          setCopied(true)
          setTimeout(() => setCopied(false), 2000)
        } catch {
          // Clipboard blocked: the full link is on the QR card and in settings.
        }
      }}
      className={cn("pressable grid w-11 place-items-center text-foreground/80 hover:bg-muted hover:text-foreground", className)}
    >
      {copied ? <CheckIcon className="pop size-4" aria-hidden /> : <LinkIcon className="size-4" aria-hidden />}
      <span className="sr-only" aria-live="polite">
        {copied ? "Link copied" : ""}
      </span>
    </button>
  )
}
