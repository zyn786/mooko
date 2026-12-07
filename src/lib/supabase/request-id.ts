import "server-only"
import { cache } from "react"

/**
 * One id per server request, sent to Supabase as `x-request-id`. The database copies it onto every
 * audit row written during the request (`app.request_id()`), so a support ticket's reference finds
 * all rows of one action. Outside a React request scope (cron, scripts) each call gets a new id.
 * A reference, not a security signal: direct API callers can send their own.
 */
export const requestId = cache((): string => crypto.randomUUID())
