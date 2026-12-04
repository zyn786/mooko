import { publicEnv } from "@/config/env"

/** Upstream calls (Supabase REST/Auth) give up after this, so a slow region can't hang a page. */
export const UPSTREAM_TIMEOUT_MS = 10_000

/** `fetch` with a deadline; keeps any caller-provided abort signal working too. */
export const timedFetch: typeof fetch = (input, init) => {
  const deadline = AbortSignal.timeout(UPSTREAM_TIMEOUT_MS)
  const signal = init?.signal ? AbortSignal.any([init.signal, deadline]) : deadline
  return fetch(input, { ...init, signal })
}

/**
 * Session cookie flags. `Secure` whenever the app is served over https (production, previews),
 * off on http://localhost where Safari would drop Secure cookies. `httpOnly` stays off by design:
 * the browser client (MFA screen) must read the session; the strict CSP blocks injected scripts.
 */
export const sessionCookieOptions = {
  path: "/",
  sameSite: "lax" as const,
  secure: publicEnv.NEXT_PUBLIC_APP_URL.startsWith("https://"),
}
