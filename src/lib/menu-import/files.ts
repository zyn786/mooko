import { IMPORT_LIMITS, SUPPORTED_MEDIA_TYPES, type SupportedMediaType } from "@/features/menu-import/schema"
import { sniffFileType } from "@/lib/file-sniff"
import { ImportError } from "./errors"

export type CheckedFile = { name: string; mediaType: SupportedMediaType; data: Uint8Array }

function isSupported(type: string | null): type is SupportedMediaType {
  return type !== null && (SUPPORTED_MEDIA_TYPES as readonly string[]).includes(type)
}

/** Checks count, sizes and real file types (from the bytes, never the browser's label). */
export async function readUploads(files: File[]): Promise<CheckedFile[]> {
  if (files.length === 0) throw new ImportError("bad_request", "Add at least one photo or PDF of the menu.")
  if (files.length > IMPORT_LIMITS.maxFiles) {
    throw new ImportError("bad_request", `Add up to ${IMPORT_LIMITS.maxFiles} files at a time.`)
  }
  if (files.reduce((sum, f) => sum + f.size, 0) > IMPORT_LIMITS.maxTotalBytes) {
    throw new ImportError("too_large", "These files are too large together. Use fewer or smaller photos.")
  }
  const out: CheckedFile[] = []
  for (const file of files) {
    const data = new Uint8Array(await file.arrayBuffer())
    const mediaType = sniffFileType(data.subarray(0, 16))
    const label = file.name.slice(0, 60) || "A file"
    if (!isSupported(mediaType)) throw new ImportError("unsupported_file", `"${label}" is not a JPG, PNG, WebP or PDF file.`)
    if (mediaType === "application/pdf" && data.byteLength > IMPORT_LIMITS.maxPdfBytes) {
      throw new ImportError("too_large", `"${label}" is too large. Send photos of the pages instead.`)
    }
    out.push({ name: file.name, mediaType, data })
  }
  return out
}
