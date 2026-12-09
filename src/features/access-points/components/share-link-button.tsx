"use client"

import { useSyncExternalStore } from "react"
import { Share2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"

const noopSubscribe = () => () => {}
const hasWebShare = () => typeof navigator.share === "function"

/**
 * Phones only: opens the system share sheet with the restaurant link. Rendered hidden and shown
 * after mount only where the Web Share API exists, so server and client HTML match.
 */
export function ShareLinkButton({ url, title }: { url: string; title: string }) {
  // false on the server and during hydration, the real answer after mount.
  const canShare = useSyncExternalStore(noopSubscribe, hasWebShare, () => false)

  return (
    <Button
      type="button"
      variant="ghost"
      hidden={!canShare}
      aria-label="Share your restaurant link"
      className="relative hit-target h-11 bg-white/10 px-4 text-white hover:bg-white/20 hover:text-white max-sm:flex-1 max-sm:text-sm sm:hidden"
      onClick={() => {
        // Rejects with AbortError when the person closes the sheet; nothing to report.
        navigator.share({ title, url }).catch(() => {})
      }}
    >
      <Share2Icon className="size-4" aria-hidden /> Share
    </Button>
  )
}
