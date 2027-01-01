import "server-only"
import type { DraftMenu, ExtractionStats, FailedFile } from "@/features/menu-import/schema"
import { ImportError, ProviderError } from "./errors"
import type { CheckedFile } from "./files"
import { buildDraft, coerceExtraction, type ExtractedPage } from "./normalize"
import type { MenuReader } from "./provider"

export type ExtractionResult = { menu: DraftMenu; stats: ExtractionStats; warnings: string[]; failed: FailedFile[] }

async function mapPool<T, R>(items: T[], limit: number, fn: (item: T, index: number) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length)
  let next = 0
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const index = next++
        results[index] = await fn(items[index]!, index)
      }
    }),
  )
  return results
}

/**
 * Reads every file (3 at a time) and merges the pages into one draft. A page that fails is skipped
 * and listed in `failed`; the scan fails only when no page yields a menu.
 */
export async function extractMenu(
  files: CheckedFile[],
  read: MenuReader,
  signal: AbortSignal,
  idGen?: () => string,
): Promise<ExtractionResult> {
  const outcomes = await mapPool(files, 3, async (file) => {
    try {
      return { page: coerceExtraction(await read({ mediaType: file.mediaType, data: file.data }, signal)), error: null as unknown }
    } catch (error) {
      return { page: null as ExtractedPage | null, error }
    }
  })

  const failed: FailedFile[] = []
  const pages: ExtractedPage[] = []
  let firstError: unknown = null
  outcomes.forEach((o, i) => {
    if (o.page === null) {
      firstError ??= o.error
      failed.push({ file: i, reason: "unreadable" })
    } else if (!o.page.isMenu) {
      failed.push({ file: i, reason: "not_a_menu" })
    } else {
      pages.push({ ...o.page, file: i })
    }
  })

  if (pages.length === 0) {
    if (firstError instanceof ProviderError) throw new ImportError("provider_failed", firstError.message, { cause: firstError })
    if (firstError) throw new ImportError("provider_failed", "We couldn't read the menu. Please try again.", { cause: firstError })
    throw new ImportError(
      "not_a_menu",
      "We couldn't find a menu in that file. Try a flat, well-lit photo taken straight on, with the whole page in frame.",
    )
  }

  const { menu, warnings } = buildDraft(pages, idGen)
  return {
    menu,
    warnings,
    failed,
    stats: {
      pages: files.length,
      failedPages: failed.length,
      categories: menu.categories.length,
      items: menu.categories.reduce((n, c) => n + c.items.length, 0),
    },
  }
}
