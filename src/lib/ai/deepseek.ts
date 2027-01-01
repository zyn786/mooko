import "server-only"

/**
 * DeepSeek's chat API over plain fetch (docs: api-docs.deepseek.com). Used by the menu scan and by
 * "Help me choose". `deepseek-flash` is their only model that reads images.
 */
const API = "https://api.deepseek.com"
const MODEL = "deepseek-flash"

export type AiErrorKind =
  /** Key, balance or account: only Mooko can fix it. */
  | "setup"
  /** This request was turned down; sending it again won't help. */
  | "refused"
  | "busy"
  | "offline"
  | "timeout"
  | "too_long"
  | "bad_answer"

/** The message is for the server log, never for people using Mooko. */
export class AiError extends Error {
  readonly kind: AiErrorKind
  constructor(kind: AiErrorKind, message: string, options?: { cause?: unknown }) {
    super(message, options)
    this.name = "AiError"
    this.kind = kind
  }
}

type Part =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } }
  | { type: "file"; file_id: string }

async function call(apiKey: string, path: string, init: RequestInit & { signal: AbortSignal }): Promise<Response> {
  let res: Response
  try {
    res = await fetch(`${API}${path}`, { ...init, headers: { ...init.headers, Authorization: `Bearer ${apiKey}` }, cache: "no-store" })
  } catch (error) {
    if (init.signal.aborted) throw new AiError("timeout", "DeepSeek took too long", { cause: error })
    throw new AiError("offline", "DeepSeek could not be reached", { cause: error })
  }
  if (res.ok) return res
  const why = (await res.text().catch(() => "")).slice(0, 300)
  const kind: AiErrorKind =
    res.status === 401 || res.status === 402 || res.status === 403 ? "setup" : res.status === 429 || res.status >= 500 ? "busy" : "refused"
  throw new AiError(kind, `DeepSeek answered ${res.status}: ${why}`)
}

type Ask = { apiKey: string; system: string; content: string | Part[]; maxTokens: number; signal: AbortSignal; retryDelayMs?: number }

async function askOnce({ apiKey, system, content, maxTokens, signal }: Ask): Promise<unknown> {
  const res = await call(apiKey, "/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal,
    body: JSON.stringify({
      model: MODEL,
      // On by default: slow, and reading or picking doesn't need it.
      thinking: { type: "disabled" },
      temperature: 0,
      response_format: { type: "json_object" },
      max_tokens: maxTokens,
      messages: [
        { role: "system", content: system },
        { role: "user", content },
      ],
    }),
  })
  let choice: { finish_reason?: string; message?: { content?: string | null } } | undefined
  try {
    choice = ((await res.json()) as { choices?: (typeof choice)[] }).choices?.[0]
  } catch (error) {
    if (signal.aborted) throw new AiError("timeout", "DeepSeek took too long", { cause: error })
    throw new AiError("bad_answer", "DeepSeek's reply could not be read", { cause: error })
  }
  if (choice?.finish_reason === "length") throw new AiError("too_long", "DeepSeek's answer was cut off")
  if (choice?.finish_reason === "content_filter") throw new AiError("refused", "DeepSeek's content filter stopped the answer")
  try {
    return JSON.parse(choice?.message?.content ?? "") as unknown
  } catch (error) {
    throw new AiError("bad_answer", "DeepSeek's answer was not JSON", { cause: error })
  }
}

/**
 * One question, one JSON answer. The system prompt must describe the JSON (and say "json"): DeepSeek
 * promises valid JSON, not its shape, so callers check what they get. A blank answer, a busy server
 * and a lost connection get one more try.
 */
export async function askJson(ask: Ask): Promise<unknown> {
  try {
    return await askOnce(ask)
  } catch (error) {
    const again = error instanceof AiError && ["busy", "offline", "bad_answer"].includes(error.kind) && !ask.signal.aborted
    if (!again) throw error
    await new Promise((done) => setTimeout(done, ask.retryDelayMs ?? 800))
    return askOnce(ask)
  }
}

/**
 * PDFs can't be sent inside a question: DeepSeek reads them from its file store. The copy is deleted
 * as soon as `read` is done, and expires after an hour (their minimum) should that fail.
 */
export async function withUploadedPdf<T>(
  apiKey: string,
  data: Uint8Array,
  signal: AbortSignal,
  read: (fileId: string) => Promise<T>,
): Promise<T> {
  const form = new FormData()
  // Their API needs the purpose before the file.
  form.set("purpose", "text_recognition")
  form.set("expires_after[anchor]", "created_at")
  form.set("expires_after[seconds]", "3600")
  form.set("file", new Blob([new Uint8Array(data)], { type: "application/pdf" }), "menu.pdf")
  const res = await call(apiKey, "/files", { method: "POST", body: form, signal })
  const { id } = (await res.json().catch(() => ({}))) as { id?: unknown }
  if (typeof id !== "string") throw new AiError("bad_answer", "DeepSeek gave no file id")
  try {
    return await read(id)
  } finally {
    // Its own time limit: the file must go even when reading ran out of time.
    await call(apiKey, `/files/${encodeURIComponent(id)}`, { method: "DELETE", signal: AbortSignal.timeout(4_000) }).catch((error: unknown) =>
      console.error("[ai] uploaded PDF not deleted, it expires within an hour", error instanceof Error ? error.message : error),
    )
  }
}
