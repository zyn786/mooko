import "server-only"
import { optionalServerEnv } from "@/config/server-env"

export const TURNSTILE_FIELD = "cf-turnstile-response"
const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify"

export type TurnstileResult = "ok" | "failed" | "disabled"

/**
 * Verifies a Cloudflare Turnstile token server-side.
 * - No TURNSTILE_SECRET_KEY → "disabled" (CAPTCHA off; honeypots + rate limits still apply).
 * - Configured → fails CLOSED: a missing/invalid token or an unreachable Cloudflare is "failed".
 */
export async function verifyTurnstile(
  token: string | null | undefined,
  remoteIp?: string | null,
  fetchImpl: typeof fetch = fetch,
): Promise<TurnstileResult> {
  const secret = optionalServerEnv("TURNSTILE_SECRET_KEY")
  if (!secret) return "disabled"
  if (!token || token.length > 2048) return "failed"
  try {
    const body = new URLSearchParams({ secret, response: token })
    if (remoteIp) body.set("remoteip", remoteIp)
    const res = await fetchImpl(VERIFY_URL, { method: "POST", body, signal: AbortSignal.timeout(5000) })
    if (!res.ok) return "failed"
    const data = (await res.json()) as { success?: boolean }
    return data.success === true ? "ok" : "failed"
  } catch (error) {
    console.error("[turnstile] verification error", error instanceof Error ? error.message : error)
    return "failed"
  }
}

export const CAPTCHA_FAILED = "Please complete the check that you're not a robot, then try again."
