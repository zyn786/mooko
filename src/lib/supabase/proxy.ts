import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"
import { publicEnv } from "@/config/env"
import { isV2Enabled } from "@/config/flag-rules"
import { isProtectedPath, isSuperAdminPath } from "@/lib/navigation"
import { sessionCookieOptions, timedFetch } from "./options"

/**
 * Refreshes the Supabase session cookie on every matched request and performs an
 * optimistic redirect for protected areas. Real authorization happens again in the
 * server code that reads data (Data Access Layer + RLS).
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient(publicEnv.NEXT_PUBLIC_SUPABASE_URL, publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookieOptions: sessionCookieOptions,
    global: { fetch: timedFetch },
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value))
      },
    },
  })

  // Do not run code between createServerClient and getClaims().
  const { data } = await supabase.auth.getClaims()
  const userId = typeof data?.claims?.sub === "string" ? data.claims.sub : null
  const signedIn = Boolean(userId)
  const { pathname, search } = request.nextUrl

  if (!signedIn && isProtectedPath(pathname)) {
    const url = request.nextUrl.clone()
    url.pathname = "/login"
    url.search = `?next=${encodeURIComponent(`${pathname}${search}`)}`
    return redirectWithCookies(url, response)
  }

  if (signedIn && pathname === "/login") {
    const url = request.nextUrl.clone()
    url.pathname = "/dashboard"
    url.search = ""
    return redirectWithCookies(url, response)
  }

  // Super Admin: answer 404 before the page streams, so the status is a real 404 (the layout's
  // own notFound() runs after streaming starts and can only send 200). The layout still checks
  // the role and AAL2; this only decides the status code. A failed lookup falls through to it.
  if (userId && isSuperAdminPath(pathname)) {
    const eventsOff = (pathname === "/super-admin/events" || pathname.startsWith("/super-admin/events/")) && !isV2Enabled("EVENTS")
    if (eventsOff) return notFoundWithCookies(request, response)
    const { data: role, error } = await supabase
      .from("user_roles")
      .select("id")
      .eq("user_id", userId)
      .eq("role", "super_admin")
      .is("revoked_at", null)
      .maybeSingle()
    if (!error && !role) return notFoundWithCookies(request, response)
  }

  return response
}

function redirectWithCookies(url: URL, from: NextResponse) {
  const redirect = NextResponse.redirect(url)
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
  return redirect
}

/** Renders the app's not-found page with status 404 (no route matches this internal path). */
function notFoundWithCookies(request: NextRequest, from: NextResponse) {
  const rewrite = NextResponse.rewrite(new URL("/_not-found-404", request.url), { status: 404 })
  from.cookies.getAll().forEach((cookie) => rewrite.cookies.set(cookie))
  return rewrite
}
