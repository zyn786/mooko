"use client"

import { DownloadIcon, EllipsisIcon, ExternalLinkIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

/** The Feedback page's less frequent actions: the CSV export and the guest feedback form. */
export function FeedbackMoreMenu({
  exportHref,
  exportLabel,
  exportNote,
  formHref,
}: {
  /** Absent when there is nothing to export or the caller may not (staff). */
  exportHref?: string
  exportLabel: string
  /** Screen-reader detail for the export (it holds guest contact details). */
  exportNote: string
  /** The public form, only while the page is live. */
  formHref?: string
}) {
  if (!exportHref && !formHref) return null
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" className="relative hit-target size-11 bg-white" aria-label="More feedback actions">
          <EllipsisIcon aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        {exportHref ? (
          <DropdownMenuItem asChild className="min-h-11 cursor-pointer">
            {/* The list as filtered, every page; a plain download link. */}
            <a href={exportHref} download>
              <DownloadIcon aria-hidden /> {exportLabel}
              <span className="sr-only"> ({exportNote})</span>
            </a>
          </DropdownMenuItem>
        ) : null}
        {formHref ? (
          <DropdownMenuItem asChild className="min-h-11 cursor-pointer">
            <a href={formHref} target="_blank" rel="noopener">
              <ExternalLinkIcon aria-hidden /> Open the guest feedback form
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
