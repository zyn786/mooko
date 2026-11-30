"use client"

import { useId, useRef, useState } from "react"
import { ImageIcon, Loader2Icon, Trash2Icon, UploadIcon } from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"

const ACCEPTED = ["image/jpeg", "image/png", "image/webp"]
const MAX_BYTES = 5 * 1024 * 1024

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

export function ImageUpload({
  restaurantId,
  kind,
  value,
  onChange,
  label,
  aspect = "square",
  disabled,
}: {
  restaurantId: string
  kind: "logo" | "cover" | "menu"
  value: string | null
  onChange: (url: string | null) => void
  label: string
  aspect?: "square" | "wide"
  disabled?: boolean
}) {
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function upload(file: File) {
    setError(null)
    if (!ACCEPTED.includes(file.type)) return setError("Use a JPG, PNG or WebP image.")
    if (file.size > MAX_BYTES) return setError("Image must be 5 MB or smaller.")

    setBusy(true)
    try {
      const signRes = await fetch("/api/uploads/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ restaurantId, kind }),
      })
      const sign = (await signRes.json()) as SignResponse & { error?: string }
      if (!signRes.ok) throw new Error(sign.error ?? "Upload not allowed.")

      const body = new FormData()
      body.append("file", file)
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
      if (!uploadRes.ok || !uploaded.secure_url) {
        throw new Error(uploaded.error?.message ?? "Upload failed.")
      }
      onChange(uploaded.secure_url)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed. Try again.")
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  return (
    <div className="space-y-2">
      <label htmlFor={inputId} className="text-sm font-medium">
        {label}
      </label>
      <div className={cn("flex gap-4", aspect === "wide" ? "flex-col" : "items-center")}>
        <div
          className={cn(
            "relative grid shrink-0 place-items-center overflow-hidden border bg-muted",
            aspect === "wide" ? "aspect-[3/1] w-full rounded-xl" : "size-24 rounded-2xl",
          )}
        >
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element -- preview of a just-uploaded remote image
            <img src={value} alt="" className="size-full object-cover" />
          ) : (
            <ImageIcon className="size-6 text-muted-foreground" aria-hidden />
          )}
          {busy ? (
            <div className="absolute inset-0 grid place-items-center bg-white/70">
              <Loader2Icon className="size-6 animate-spin" aria-hidden />
            </div>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept={ACCEPTED.join(",")}
            className="sr-only"
            disabled={disabled || busy}
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void upload(file)
            }}
          />
          <Button
            type="button"
            variant="outline"
            className="h-11 bg-white"
            disabled={disabled || busy}
            onClick={() => inputRef.current?.click()}
          >
            <UploadIcon aria-hidden />
            {value ? "Replace" : "Upload"}
          </Button>
          {value ? (
            <Button
              type="button"
              variant="ghost"
              className="h-11"
              disabled={disabled || busy}
              onClick={() => onChange(null)}
            >
              <Trash2Icon aria-hidden />
              Remove
            </Button>
          ) : null}
        </div>
      </div>
      <p className="text-xs text-muted-foreground">JPG, PNG or WebP, up to 5 MB.</p>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}
