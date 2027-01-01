"use client"

import { useId, useRef, useState } from "react"
import { ImageIcon, Loader2Icon, Trash2Icon, UploadIcon } from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { ACCEPTED_TYPES, prepareImage } from "@/lib/image-prep"

type SignResponse = {
  cloudName: string
  apiKey: string
  signature: string
  timestamp: number
  folder: string
  allowed_formats: string
  transformation: string
  maxBytes: number
}

type Kind = "logo" | "cover" | "menu"

const SIGN_URL = "/api/uploads/sign"

/**
 * One signed upload, straight from the browser to Cloudinary: checks the type and size, shrinks big
 * phone photos, returns the image's address. Throws an Error with a message people can read.
 */
export async function uploadImage(
  original: File,
  { restaurantId, kind, signUrl = SIGN_URL }: { restaurantId?: string; kind?: Kind; signUrl?: string },
): Promise<string> {
  const prepared = await prepareImage(original, kind ?? "brand")
  if ("error" in prepared) throw new Error(prepared.error)
  const signRes = await fetch(signUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ restaurantId, kind }),
  })
  const sign = (await signRes.json()) as SignResponse & { error?: string }
  if (!signRes.ok) throw new Error(sign.error ?? "Upload not allowed.")

  const body = new FormData()
  body.append("file", prepared.file)
  body.append("api_key", sign.apiKey)
  body.append("timestamp", String(sign.timestamp))
  body.append("signature", sign.signature)
  body.append("folder", sign.folder)
  body.append("allowed_formats", sign.allowed_formats)
  body.append("transformation", sign.transformation)

  const uploadRes = await fetch(`https://api.cloudinary.com/v1_1/${sign.cloudName}/image/upload`, {
    method: "POST",
    body,
  })
  const uploaded = (await uploadRes.json()) as { secure_url?: string; error?: { message?: string } }
  if (!uploadRes.ok || !uploaded.secure_url) throw new Error(uploaded.error?.message ?? "Upload failed.")
  return uploaded.secure_url
}

/** Signed direct upload to Cloudinary. Returns state plus a hidden file input to render once. */
export function useImageUpload({
  restaurantId,
  kind,
  signUrl = SIGN_URL,
  onChange,
  disabled,
  inputHidden = false,
}: {
  restaurantId?: string
  kind?: Kind
  /** Admin brand images use /api/admin/uploads/sign (no restaurant). */
  signUrl?: string
  onChange: (url: string | null) => void
  disabled?: boolean
  /**
   * Set when the caller has its own button that calls `pick()`: the file input is then left out of
   * the Tab order and the accessibility tree (no second "Choose file / No file chosen" control).
   */
  inputHidden?: boolean
}) {
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function upload(original: File) {
    setError(null)
    setBusy(true)
    try {
      onChange(await uploadImage(original, { restaurantId, kind, signUrl }))
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed. Try again.")
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  const input = (
    <input
      ref={inputRef}
      id={inputId}
      type="file"
      accept={ACCEPTED_TYPES.join(",")}
      className="sr-only"
      tabIndex={inputHidden ? -1 : undefined}
      aria-hidden={inputHidden || undefined}
      disabled={disabled || busy}
      onChange={(e) => {
        const file = e.target.files?.[0]
        if (file) void upload(file)
      }}
    />
  )
  /** Phones: open the camera straight away (`capture` only for this pick; `pick` stays the library). */
  function pickCamera() {
    const el = inputRef.current
    if (!el) return
    el.setAttribute("capture", "environment")
    el.click()
    requestAnimationFrame(() => el.removeAttribute("capture"))
  }
  return { inputId, input, busy, error, pick: () => inputRef.current?.click(), pickCamera }
}

/** Upload + Remove buttons for one image; the `label` is the accessible name prefix. */
export function ImageUploadButtons({
  upload,
  value,
  onRemove,
  label,
  disabled,
}: {
  upload: ReturnType<typeof useImageUpload>
  value: string | null
  onRemove: () => void
  label: string
  disabled?: boolean
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {upload.input}
      <Button
        type="button"
        variant="outline"
        className="h-10 bg-white"
        disabled={disabled || upload.busy}
        onClick={upload.pick}
        aria-label={`${value ? "Replace" : "Upload"} ${label.toLowerCase()}`}
      >
        {upload.busy ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
        <UploadIcon aria-hidden />
        {value ? "Replace" : "Upload"}
      </Button>
      {value ? (
        <Button
          type="button"
          variant="ghost"
          className="h-10"
          disabled={disabled || upload.busy}
          onClick={onRemove}
          aria-label={`Remove ${label.toLowerCase()}`}
        >
          <Trash2Icon aria-hidden />
          Remove
        </Button>
      ) : null}
    </div>
  )
}

export function ImageUpload({
  restaurantId,
  kind,
  signUrl,
  value,
  onChange,
  label,
  aspect = "square",
  disabled,
}: {
  restaurantId?: string
  kind?: Kind
  signUrl?: string
  value: string | null
  onChange: (url: string | null) => void
  label: string
  aspect?: "square" | "wide"
  disabled?: boolean
}) {
  const upload = useImageUpload({ restaurantId, kind, signUrl, onChange, disabled })

  return (
    <div className="space-y-2">
      <label htmlFor={upload.inputId} className="text-sm font-medium">
        {label}
      </label>
      <div className={cn("flex gap-4", aspect === "wide" ? "flex-col gap-3" : "items-center")}>
        <div
          className={cn(
            "relative grid shrink-0 place-items-center overflow-hidden border bg-muted",
            aspect === "wide" ? "aspect-[4/1] w-full rounded-xl" : "size-20 rounded-2xl",
          )}
        >
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element -- preview of a just-uploaded remote image
            <img src={value} alt="" className="size-full object-cover" />
          ) : (
            <ImageIcon className="size-6 text-muted-foreground" aria-hidden />
          )}
          {upload.busy ? (
            <div className="absolute inset-0 grid place-items-center bg-white/70">
              <Loader2Icon className="size-6 animate-spin" aria-hidden />
            </div>
          ) : null}
        </div>
        <div className="space-y-1">
          <ImageUploadButtons upload={upload} value={value} onRemove={() => onChange(null)} label={label} disabled={disabled} />
          <p className="text-xs text-muted-foreground">JPG, PNG or WebP. Large phone photos are shrunk for you.</p>
        </div>
      </div>
      {upload.error ? (
        <p role="alert" className="text-sm text-destructive">
          {upload.error}
        </p>
      ) : null}
    </div>
  )
}
