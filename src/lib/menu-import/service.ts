import "server-only"
import type { DraftMenu, ExtractionStats } from "@/features/menu-import/schema"
import { ImportError, ProviderError } from "./errors"
import type { CheckedFile } from "./files"
import { buildDraft, coerceExtraction, type ExtractedPage } from "./normalize"
import type { MenuReader } from "./provider"

export type ExtractionResult = { menu: DraftMenu; stats: ExtractionStats; warnings: string[] }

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
 * with a warning; the scan fails only when no page yields a menu.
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

  const warnings: string[] = []
  const pages: ExtractedPage[] = []
  let failedPages = 0
  let firstError: unknown = null
  outcomes.forEach((o, i) => {
    if (o.page === null) {
      failedPages++
      firstError ??= o.error
      warnings.push(`File ${i + 1} couldn't be read and was skipped.`)
    } else if (!o.page.isMenu) {
      failedPages++
      warnings.push(`File ${i + 1} doesn't look like a menu and was skipped.`)
    } else {
      pages.push(o.page)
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

  const { menu, warnings: draftWarnings } = buildDraft(pages, idGen)
  return {
    menu,
    warnings: [...warnings, ...draftWarnings],
    stats: {
      pages: files.length,
      failedPages,
      categories: menu.categories.length,
      items: menu.categories.reduce((n, c) => n + c.items.length, 0),
    },
  }
}
