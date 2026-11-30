import "server-only"
import { createHmac } from "node:crypto"
import { headers } from "next/headers"
import { optionalServerEnv } from "@/config/server-env"

/** Best-effort client IP from proxy headers (Vercel sets x-forwarded-for). */
export async function getClientIp(): Promise<string> {
  const h = await headers()
  const forwarded = h.get("x-forwarded-for")
  if (forwarded) return forwarded.split(",")[0]!.trim()
  return h.get("x-real-ip")?.trim() || "unknown"
}

/**
 * Keyed hash so raw IPs / emails never reach the database or logs.
 * Falls back to a fixed dev key only outside production.
 */
export function hashIdentifier(value: string): string {
  const key =
    optionalServerEnv("APP_ENCRYPTION_KEY") ??
    (process.env.NODE_ENV === "production" ? null : "mooko-dev-only-key")
  if (!key) throw new Error("APP_ENCRYPTION_KEY is required in production")
  return createHmac("sha256", key).update(value.toLowerCase()).digest("base64url").slice(0, 32)
}
