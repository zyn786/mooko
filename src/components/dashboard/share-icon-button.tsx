"use client"

import { useSyncExternalStore } from "react"
import { Share2Icon } from "lucide-react"
import { cn } from "cn"

const noop = () => () => {}

/**
 * Icon-only share button, shown only where the browser can share (phones, some tablets). Hidden in
 * the server HTML and on first render, so hydration matches; then revealed if navigator.share exists.
 */
export function ShareIconButton({
  title,
  url,
  label,
  className,
}: {
  title: string
  url: string
  label: string
  className?: string
}) {
  const canShare = useSyncExternalStore(
    noop,
    () => typeof navigator.share === "function",
    () => false,
  )
  return (
    <button
      type="button"
      hidden={!canShare}
      aria-label={label}
      onClick={() => {
        // Dismissing the share sheet rejects: nothing to do.
        navigator.share({ title, url }).catch(() => {})
      }}
      className={cn(className)}
    >
      <Share2Icon className="size-4" aria-hidden />
    </button>
  )
}
