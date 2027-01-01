import "server-only"
import type { SupportedMediaType } from "@/features/menu-import/schema"
import { AiError, askJson, withUploadedPdf, type AiErrorKind } from "@/lib/ai/deepseek"
import { ProviderError } from "./errors"
import { SYSTEM_PROMPT, USER_PROMPT } from "./prompt"

/** One dense page of ~300 items fits well inside this. */
const MAX_OUTPUT_TOKENS = 32_000

export type MenuPage = { mediaType: SupportedMediaType; data: Uint8Array }

/** Reads one page and returns the raw JSON answer (validated afterwards by normalize.ts). */
export type MenuReader = (page: MenuPage, signal: AbortSignal) => Promise<unknown>

/** What the owner reads. Only "refused" is about their file. */
const MESSAGE: Record<AiErrorKind, string> = {
  setup: "Menu scanning isn't working right now. Please try again later, or add items by hand.",
  refused: "This file couldn't be read. Try a clearer photo or a JPG instead.",
  busy: "The menu reader is busy right now. Please try again in a minute.",
  offline: "We couldn't reach the menu reader. Please try again.",
  timeout: "Reading the menu took too long. Try fewer photos at a time.",
  too_long: "This page has too much on it to read at once. Photograph it in two halves.",
  bad_answer: "The menu reader gave an unreadable answer. Please try again.",
}

export function createMenuReader(apiKey: string): MenuReader {
  return async ({ mediaType, data }, signal) => {
    const ask = (file: { type: "image_url"; image_url: { url: string } } | { type: "file"; file_id: string }) =>
      askJson({
        apiKey,
        system: SYSTEM_PROMPT,
        content: [file, { type: "text", text: USER_PROMPT }],
        maxTokens: MAX_OUTPUT_TOKENS,
        signal,
      })
    try {
      if (mediaType === "application/pdf") {
        return await withUploadedPdf(apiKey, data, signal, (id) => ask({ type: "file", file_id: id }))
      }
      const base64 = Buffer.from(data.buffer, data.byteOffset, data.byteLength).toString("base64")
      return await ask({ type: "image_url", image_url: { url: `data:${mediaType};base64,${base64}` } })
    } catch (error) {
      if (!(error instanceof AiError)) throw error
      // The real reason; the owner only sees the sentence above.
      console.error("[menu-import] page not read:", error.kind, error.message)
      throw new ProviderError(MESSAGE[error.kind], { cause: error })
    }
  }
}
