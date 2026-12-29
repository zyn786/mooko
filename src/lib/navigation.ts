/**
 * Returns a safe same-origin path to redirect to after auth, or the fallback.
 * Rejects absolute URLs, protocol-relative URLs ("//evil.com"), backslash tricks
 * ("/\\evil.com") and anything that is not a plain path.
 */
export function safeNextPath(next: unknown, fallback = "/dashboard"): string {
  if (typeof next !== "string") return fallback
  const value = next.trim()
  if (value.length === 0 || value.length > 512) return fallback
  if (!value.startsWith("/")) return fallback
  if (value.startsWith("//") || value.startsWith("/\\")) return fallback
  if (/[\u0000-\u001f\\]/.test(value)) return fallback
  try {
    const url = new URL(value, "https://mooko.invalid")
    if (url.origin !== "https://mooko.invalid") return fallback
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return fallback
  }
}

/**
 * Route prefixes that require a signed-in user (optimistic check in the proxy). Redirecting here,
 * before the page streams, gives a real 307; a page's own redirect after streaming starts is a
 * 200 with a client-side redirect.
 */
export const PROTECTED_PREFIXES = ["/dashboard", "/super-admin", "/onboarding"] as const

/** The Super Admin area: the proxy answers 404 to signed-in users without the role. */
export function isSuperAdminPath(pathname: string): boolean {
  return pathname === "/super-admin" || pathname.startsWith("/super-admin/")
}

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
}
