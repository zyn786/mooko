import "server-only"
import Anthropic from "@anthropic-ai/sdk"
import type { SupportedMediaType } from "@/features/menu-import/schema"
import { ProviderError } from "./errors"
import { MENU_OUTPUT_SCHEMA, SYSTEM_PROMPT, USER_PROMPT } from "./prompt"

export const DEFAULT_MODEL = "claude-opus-5-5"
/** One dense page of ~300 items fits well inside this; streaming keeps long answers off HTTP timeouts. */
const MAX_OUTPUT_TOKENS = 32_000

export type MenuPage = { mediaType: SupportedMediaType; data: Uint8Array }

/** Reads one page and returns the raw JSON answer (validated afterwards by normalize.ts). */
export type MenuReader = (page: MenuPage, signal: AbortSignal) => Promise<unknown>

export function createClaudeReader(options: { apiKey: string; model?: string | null; client?: Anthropic }): MenuReader {
  // The SDK retries connection errors, 408/409/429 and 5xx twice with backoff.
  const client = options.client ?? new Anthropic({ apiKey: options.apiKey, maxRetries: 2 })
  const model = options.model || DEFAULT_MODEL

  return async (page, signal) => {
    const data = Buffer.from(page.data.buffer, page.data.byteOffset, page.data.byteLength).toString("base64")
    const file: Anthropic.Beta.BetaContentBlockParam =
      page.mediaType === "application/pdf"
        ? { type: "document", source: { type: "base64", media_type: "application/pdf", data } }
        : { type: "image", source: { type: "base64", media_type: page.mediaType, data } }

    let message: Anthropic.Beta.BetaMessage
    try {
      message = await client.beta.messages
        .stream(
          {
            model,
            max_tokens: MAX_OUTPUT_TOKENS,
            // Transcription, not reasoning: low effort keeps a page well inside the 60 s route limit.
            output_config: { effort: "low", format: { type: "json_schema", schema: MENU_OUTPUT_SCHEMA } },
            // If a safety check declines, the API retries on a suitable model inside the same call.
            betas: ["server-side-fallback-2026-07-01"],
            fallbacks: "default",
            system: SYSTEM_PROMPT,
            messages: [{ role: "user", content: [file, { type: "text", text: USER_PROMPT }] }],
          },
          { signal },
        )
        .finalMessage()
    } catch (error) {
      if (signal.aborted) throw new ProviderError("Reading the menu took too long. Try fewer photos at a time.", { cause: error })
      if (error instanceof Anthropic.RateLimitError) {
        throw new ProviderError("The menu reader is busy right now. Please try again in a minute.", { cause: error })
      }
      if (error instanceof Anthropic.BadRequestError) {
        throw new ProviderError("This file couldn't be read. Try a clearer photo or a JPG instead.", { cause: error })
      }
      if (error instanceof Anthropic.APIError || error instanceof Anthropic.APIConnectionError) {
        throw new ProviderError("We couldn't reach the menu reader. Please try again.", { cause: error })
      }
      throw error
    }

    if (message.stop_reason === "refusal") throw new ProviderError("This file couldn't be read as a menu.")
    if (message.stop_reason === "max_tokens") {
      throw new ProviderError("This page has too much on it to read at once. Photograph it in two halves.")
    }
    const text = message.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("")
    try {
      return JSON.parse(text) as unknown
    } catch (error) {
      throw new ProviderError("The menu reader gave an unreadable answer. Please try again.", { cause: error })
    }
  }
}
