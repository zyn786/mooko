import { IMPORT_LIMITS } from "./schema"

/** Longest edge in px and JPEG quality. */
export type PhotoSize = { edge: number; quality: number }

/** Best first. 2000 px is plenty to read menu text; the last one is still readable on a clear photo. */
const SIZES: PhotoSize[] = [
  { edge: 2000, quality: 0.85 },
  { edge: 2000, quality: 0.7 },
  { edge: 1700, quality: 0.7 },
  { edge: 1400, quality: 0.65 },
]

/**
 * Shrinks a menu photo in the browser before upload: phone photos are 3-8 MB, over the request
 * limit. PDFs and anything the browser can't decode go up unchanged (the server checks them by
 * their bytes).
 */
async function prepareFile(file: File, { edge, quality }: PhotoSize): Promise<File> {
  if (file.type === "application/pdf" || !file.type.startsWith("image/")) return file
  if (typeof createImageBitmap !== "function" || typeof document === "undefined") return file
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" })
    const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height))
    const width = Math.round(bitmap.width * scale)
    const height = Math.round(bitmap.height * scale)
    const canvas = document.createElement("canvas")
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext("2d")
    if (!ctx) return file
    ctx.fillStyle = "#ffffff"
    ctx.fillRect(0, 0, width, height)
    ctx.drawImage(bitmap, 0, 0, width, height)
    bitmap.close?.()
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality))
    if (!blob) return file
    if (blob.size >= file.size && scale === 1) return file
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.jpg`, { type: "image/jpeg" })
  } catch {
    return file
  }
}

/** Every file, ready to upload together: detailed photos are shrunk further until they all fit. */
export async function prepareFiles(files: File[], encode = prepareFile): Promise<File[]> {
  for (const size of SIZES) {
    const out = await Promise.all(files.map((f) => encode(f, size)))
    if (out.reduce((n, f) => n + f.size, 0) <= IMPORT_LIMITS.maxTotalBytes) return out
  }
  throw new Error("These files are too large together. Scan fewer at a time.")
}
