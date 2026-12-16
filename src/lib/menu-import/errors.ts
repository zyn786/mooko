export type ImportErrorCode =
  | "unauthorized"
  | "forbidden"
  | "bad_request"
  | "too_large"
  | "unsupported_file"
  | "rate_limited"
  | "not_a_menu"
  | "provider_failed"
  | "unavailable"

const STATUS: Record<ImportErrorCode, number> = {
  unauthorized: 401,
  forbidden: 403,
  bad_request: 400,
  too_large: 413,
  unsupported_file: 415,
  rate_limited: 429,
  not_a_menu: 422,
  provider_failed: 502,
  unavailable: 503,
}

/** Error whose message is safe to show to the owner. */
export class ImportError extends Error {
  readonly code: ImportErrorCode
  constructor(code: ImportErrorCode, message: string, options?: { cause?: unknown }) {
    super(message, options)
    this.name = "ImportError"
    this.code = code
  }
  get status(): number {
    return STATUS[this.code]
  }
}

/** One page couldn't be read by the AI. The message is safe to show. */
export class ProviderError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options)
    this.name = "ProviderError"
  }
}
