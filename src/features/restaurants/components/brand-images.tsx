"use client"

import { ImageIcon, Loader2Icon } from "lucide-react"
import { ImageUploadButtons, useImageUpload } from "@/components/image-upload"

/**
 * Logo + cover edited together, laid out like the top of the guest page: cover banner with
 * the logo overlapping it, and both upload controls in one aligned row underneath.
 */
export function BrandImages({
  restaurantId,
  name,
  logo,
  cover,
  onLogo,
  onCover,
}: {
  restaurantId: string
  name: string
  logo: string | null
  cover: string | null
  onLogo: (url: string | null) => void
  onCover: (url: string | null) => void
}) {
  const logoUp = useImageUpload({ restaurantId, kind: "logo", onChange: onLogo })
  const coverUp = useImageUpload({ restaurantId, kind: "cover", onChange: onCover })
  const initials = (name.trim() || "?")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase()
  const error = logoUp.error ?? coverUp.error

  return (
    <div className="space-y-4">
      <div className="relative pb-9">
        <div className="relative grid aspect-[3/1] w-full place-items-center overflow-hidden rounded-xl border bg-muted sm:aspect-[4/1]">
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element -- preview of an uploaded remote image
            <img src={cover} alt="" className="size-full object-cover" />
          ) : (
            <span className="flex items-center gap-2 text-sm text-muted-foreground">
              <ImageIcon className="size-5" aria-hidden /> Cover photo
            </span>
          )}
          {coverUp.busy ? (
            <span className="absolute inset-0 grid place-items-center bg-white/70">
              <Loader2Icon className="size-6 animate-spin" aria-hidden />
            </span>
          ) : null}
        </div>
        <div className="absolute bottom-0 left-4 grid size-20 place-items-center overflow-hidden rounded-2xl bg-brand-lime ring-4 ring-white">
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element -- preview of an uploaded remote image
            <img src={logo} alt="" className="size-full object-cover" />
          ) : (
            <span aria-hidden className="font-heading text-2xl font-bold text-brand-black">
              {initials}
            </span>
          )}
          {logoUp.busy ? (
            <span className="absolute inset-0 grid place-items-center bg-white/70">
              <Loader2Icon className="size-6 animate-spin" aria-hidden />
            </span>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor={logoUp.inputId} className="block text-sm font-medium">
            Logo <span className="font-normal text-muted-foreground">· square</span>
          </label>
          <ImageUploadButtons upload={logoUp} value={logo} onRemove={() => onLogo(null)} label="Logo" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor={coverUp.inputId} className="block text-sm font-medium">
            Cover photo <span className="font-normal text-muted-foreground">· wide</span>
          </label>
          <ImageUploadButtons upload={coverUp} value={cover} onRemove={() => onCover(null)} label="Cover photo" />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">JPG, PNG or WebP, up to 5 MB each.</p>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}
