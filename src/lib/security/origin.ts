import "server-only"
import type { NextRequest } from "next/server"
import { appUrl } from "@/config/env"

/**
 * CSRF defence for mutating Route Handlers: the Origin header must match the app.
 * (Server Actions already get an equivalent check from Next.js.)
 */
export function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin")
  if (!origin) return false
  return origin === new URL(appUrl).origin || origin === request.nextUrl.origin
}
