"use client"

import { Share2Icon } from "lucide-react"
import { toast } from "sonner"

/**
 * Share the restaurant page: the phone's share menu when there is one, otherwise copy the link.
 * Only confirms what actually happened (no toast when the guest closes the share menu).
 */
export function ShareButton({
  title,
  url,
  className,
  children,
}: {
  title: string
  url: string
  className?: string
  children?: React.ReactNode
}) {
  async function share() {
    const href = new URL(url, window.location.origin).toString()
    if (navigator.share) {
      try {
        await navigator.share({ title, url: href })
      } catch {
        // Closed the share menu: nothing to report.
      }
      return
    }
    try {
      await navigator.clipboard.writeText(href)
      toast.success("Link copied")
    } catch {
      toast.error("Couldn't copy the link. Copy it from the address bar.")
    }
  }

  return (
    <button type="button" onClick={() => void share()} className={className}>
      {children ?? <Share2Icon aria-hidden />}
    </button>
  )
}
