import { IMPORT_LIMITS } from "./schema"

/**
 * Shrinks a menu photo in the browser before upload: phone photos are 3-8 MB, over the request
 * limit, and 2000 px on the long edge is plenty to read menu text. PDFs and anything the browser
 * can't decode go up unchanged (the server checks them by their bytes).
 */
export async function prepareFile(file: File): Promise<File> {
  if (file.type === "application/pdf" || !file.type.startsWith("image/")) return file
  if (typeof createImageBitmap !== "function" || typeof document === "undefined") return file
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" })
    const scale = Math.min(1, IMPORT_LIMITS.imageMaxEdge / Math.max(bitmap.width, bitmap.height))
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
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", IMPORT_LIMITS.imageJpegQuality))
    if (!blob) return file
    if (blob.size >= file.size && scale === 1) return file
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.jpg`, { type: "image/jpeg" })
  } catch {
    return file
  }
}
