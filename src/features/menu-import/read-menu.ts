import { prepareFiles } from "./image-prep"
import type { ScanResponse } from "./schema"

const FAILED = "We couldn't read the menu. Please try again."

/**
 * Sends menu photos or a PDF to be read and returns the draft to check. Null = stopped by the person;
 * throws an Error with a message they can read.
 */
export async function readMenu(
  restaurantId: string,
  files: File[],
  signal: AbortSignal,
): Promise<Extract<ScanResponse, { ok: true }> | null> {
  try {
    const body = new FormData()
    body.set("restaurantId", restaurantId)
    for (const file of await prepareFiles(files)) body.append("files", file)
    const res = await fetch("/api/menu-import", { method: "POST", body, signal })
    const data = (await res.json().catch(() => null)) as ScanResponse | null
    if (signal.aborted) return null
    if (!data) {
      throw new Error(
        res.status === 504 || res.status === 413 ? "That took too long or was too large. Try fewer photos at a time." : FAILED,
      )
    }
    if (!data.ok) throw new Error(data.message)
    return data
  } catch (e) {
    if (signal.aborted) return null
    // The browser's own network message means nothing to an owner.
    if (e instanceof TypeError) throw new Error("No connection. Check your internet and try again.")
    throw new Error(e instanceof Error && e.message ? e.message : FAILED)
  }
}
