import "server-only"
import { optionalServerEnv } from "@/config/server-env"
import { createClaudeReader, type MenuReader } from "./provider"

export { ImportError } from "./errors"
export { readUploads } from "./files"
export { extractMenu } from "./service"

const DEFAULT_DAILY_LIMIT = 10

/** The scan is offered only when an API key is configured. */
export function isMenuImportConfigured(): boolean {
  return optionalServerEnv("ANTHROPIC_API_KEY") !== null
}

export function menuImportDailyLimit(): number {
  const raw = Number(optionalServerEnv("MENU_IMPORT_DAILY_LIMIT"))
  return Number.isInteger(raw) && raw >= 1 && raw <= 100 ? raw : DEFAULT_DAILY_LIMIT
}

/** The configured reader, or null when the scan isn't set up. */
export function menuReader(): MenuReader | null {
  const apiKey = optionalServerEnv("ANTHROPIC_API_KEY")
  return apiKey ? createClaudeReader({ apiKey, model: optionalServerEnv("MENU_IMPORT_MODEL") }) : null
}
