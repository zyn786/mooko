"use client"

import { CameraIcon, Loader2Icon, XIcon } from "lucide-react"
import { useImageUpload } from "@/components/image-upload"

/**
 * Square photo tile (the menu shows item photos cropped 1:1). Tap to upload or change; X removes.
 * Photos are resized and compressed in the browser before upload (lib/image-prep).
 */
export function PhotoField({
  restaurantId,
  value,
  onChange,
}: {
  restaurantId: string
  value: string | null
  onChange: (url: string | null) => void
}) {
  const upload = useImageUpload({ restaurantId, kind: "menu", onChange })
  return (
    <div className="shrink-0 space-y-1">
      {upload.input}
      <div className="relative size-24">
        <button
          type="button"
          onClick={upload.pick}
          disabled={upload.busy}
          aria-label={value ? "Change photo" : "Add photo (optional)"}
          className="pressable relative grid size-full place-items-center overflow-hidden rounded-2xl border-2 border-dashed bg-muted/50 text-muted-foreground transition-colors hover:border-brand-black/30 hover:bg-muted"
        >
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element -- preview of the uploaded photo
            <img src={value} alt="" className="size-full object-cover" />
          ) : (
            <span className="flex flex-col items-center gap-1 text-xs font-medium">
              <CameraIcon className="size-5" aria-hidden />
              Add photo
            </span>
          )}
          {upload.busy ? (
            <span className="absolute inset-0 grid place-items-center bg-white/70">
              <Loader2Icon className="size-5 animate-spin" aria-hidden />
              <span className="sr-only">Uploading…</span>
            </span>
          ) : null}
        </button>
        {value && !upload.busy ? (
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label="Remove photo"
            className="absolute -top-2 -right-2 grid size-7 place-items-center rounded-full bg-brand-black text-white shadow"
          >
            <XIcon className="size-3.5" aria-hidden />
          </button>
        ) : null}
      </div>
      {upload.error ? (
        <p role="alert" className="max-w-24 text-xs text-destructive">
          {upload.error}
        </p>
      ) : null}
    </div>
  )
}
