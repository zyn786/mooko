/**
 * Browser-side photo preparation before upload. Phone cameras produce 4–12 MB, 4000 px photos;
 * guests see at most ~1200 px. Shrinking first makes uploads fast on 4G and lets big phone
 * photos through instead of failing a size check. Cloudinary still limits size on ingest.
 */

export const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"] as const
/** Hard limit for what we send (matches the server's documented limit). */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
/** Files above this are refused before decoding (would exhaust memory on low-end phones). */
export const MAX_SOURCE_BYTES = 25 * 1024 * 1024

type Kind = "logo" | "cover" | "menu" | "brand" | "feedback"

/** Guest feedback photos go through a Server Action (1 MB body limit): keep them well under. */
export const FEEDBACK_PHOTO_MAX_BYTES = 950 * 1024

/** Longest side we upload, and the smallest short side we accept, per image kind. */
export const IMAGE_RULES: Record<Kind, { maxSide: number; minSide: number }> = {
  logo: { maxSide: 1024, minSide: 128 },
  menu: { maxSide: 1600, minSide: 320 },
  cover: { maxSide: 2400, minSide: 600 },
  brand: { maxSide: 1200, minSide: 200 },
  feedback: { maxSide: 1280, minSide: 200 },
}

/** Pure size maths: scale (w, h) so the longest side is at most `maxSide`. Never upscales. */
export function fitWithin(width: number, height: number, maxSide: number): { width: number; height: number } {
  const longest = Math.max(width, height)
  if (longest <= maxSide) return { width, height }
  const scale = maxSide / longest
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
}

/** Plain-language problem with a file before decoding, or null when it can be tried. */
export function checkFile(file: { type: string; size: number }): string | null {
  if (!(ACCEPTED_TYPES as readonly string[]).includes(file.type)) return "Use a JPG, PNG or WebP photo."
  if (file.size > MAX_SOURCE_BYTES) return "This photo is too large. Choose one under 25 MB."
  return null
}

/** Plain-language problem with decoded dimensions, or null when they're fine. */
export function checkDimensions(width: number, height: number, kind: Kind): string | null {
  const { minSide } = IMAGE_RULES[kind]
  if (Math.min(width, height) < minSide) {
    return `This photo is too small (${width}×${height}). Use one at least ${minSide} pixels on its shortest side.`
  }
  return null
}

/**
 * Decodes, validates and (when needed) downscales + re-encodes. Logos keep PNG (transparency);
 * photos become JPEG at 0.85, which every browser can encode. Returns the original file when it
 * is already small enough and within size, so nothing is recompressed for no reason.
 */
export async function prepareImage(file: File, kind: Kind): Promise<{ file: File } | { error: string }> {
  const problem = checkFile(file)
  if (problem) return { error: problem }

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" })
  } catch {
    return { error: "We couldn't read this photo. Try a JPG or PNG." }
  }
  try {
    const tooSmall = checkDimensions(bitmap.width, bitmap.height, kind)
    if (tooSmall) return { error: tooSmall }

    const target = fitWithin(bitmap.width, bitmap.height, IMAGE_RULES[kind].maxSide)
    const needsResize = target.width !== bitmap.width
    const limit = kind === "feedback" ? FEEDBACK_PHOTO_MAX_BYTES : MAX_UPLOAD_BYTES
    if (!needsResize && file.size <= Math.min(1.5 * 1024 * 1024, limit)) return { file }

    const canvas = document.createElement("canvas")
    canvas.width = target.width
    canvas.height = target.height
    const ctx = canvas.getContext("2d")
    if (!ctx) return file.size <= limit ? { file } : { error: "This photo is too large. Try another one." }
    ctx.imageSmoothingQuality = "high"
    ctx.drawImage(bitmap, 0, 0, target.width, target.height)

    const keepPng = kind === "logo" && file.type === "image/png"
    const type = keepPng ? "image/png" : "image/jpeg"
    const encode = (quality?: number) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality))
    let blob = await encode(keepPng ? undefined : 0.85)
    // Busy photos can stay large at 0.85: one lower-quality pass before giving up.
    if (blob && blob.size > limit && !keepPng) blob = await encode(0.7)
    if (!blob) return { error: "We couldn't process this photo. Try another one." }
    if (blob.size > limit) return { error: "This photo is still too large after shrinking. Try another one." }
    const name = file.name.replace(/\.[^.]+$/, "") + (keepPng ? ".png" : ".jpg")
    return { file: new File([blob], name, { type }) }
  } finally {
    bitmap.close()
  }
}
