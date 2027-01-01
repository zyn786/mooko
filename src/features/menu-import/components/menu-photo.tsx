"use client"

import { useState } from "react"
import { FileTextIcon, ZoomInIcon, ZoomOutIcon } from "lucide-react"
import { cn } from "cn"

/** A file the owner picked, with a local address to show it. Nothing is uploaded to show it. */
export type ScanFile = { id: string; file: File; url: string }

export const isPdf = (f: ScanFile) => f.file.type === "application/pdf"

/** Small square preview of a picked file. */
export function PhotoThumb({ photo, className }: { photo: ScanFile; className?: string }) {
  return isPdf(photo) ? (
    <span className={cn("grid place-items-center bg-muted", className)}>
      <FileTextIcon className="size-6 text-muted-foreground" aria-hidden />
    </span>
  ) : (
    // eslint-disable-next-line @next/next/no-img-element -- a local file, not a served image.
    <img src={photo.url} alt="" className={cn("bg-muted object-cover", className)} />
  )
}

/** The scanned page, to compare with what was read. Tap to zoom, then drag or scroll around. */
export function MenuPhoto({ photo, className }: { photo: ScanFile; className?: string }) {
  const [zoomed, setZoomed] = useState(false)
  if (isPdf(photo)) {
    return (
      <a
        href={photo.url}
        target="_blank"
        rel="noopener"
        className={cn(
          "grid min-h-40 place-items-center content-center gap-2 rounded-2xl border bg-white p-6 text-center text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          className,
        )}
      >
        <FileTextIcon className="size-6 text-muted-foreground" aria-hidden />
        Open your PDF in a new tab
      </a>
    )
  }
  const Icon = zoomed ? ZoomOutIcon : ZoomInIcon
  return (
    <div className={cn("relative overflow-hidden rounded-2xl border bg-muted", className)}>
      <div className="h-full overflow-auto overscroll-contain" tabIndex={zoomed ? 0 : -1} role="group" aria-label="Menu photo">
        {/* eslint-disable-next-line @next/next/no-img-element -- a local file, not a served image. */}
        <img
          src={photo.url}
          alt="Your menu photo"
          onClick={() => setZoomed(!zoomed)}
          className={cn(zoomed ? "w-[250%] max-w-none cursor-zoom-out" : "size-full cursor-zoom-in object-contain")}
        />
      </div>
      <button
        type="button"
        onClick={() => setZoomed(!zoomed)}
        aria-label={zoomed ? "Zoom out" : "Zoom in"}
        className="pressable absolute right-3 bottom-3 grid size-11 place-items-center rounded-full border bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <Icon className="size-5" aria-hidden />
      </button>
    </div>
  )
}
