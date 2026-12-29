import "server-only"
import { createHash, timingSafeEqual } from "node:crypto"

/**
 * Constant-time check of an `Authorization: Bearer <secret>` header. Both sides are hashed first,
 * so the comparison takes the same time whatever the lengths.
 */
export function bearerMatches(header: string | null, secret: string): boolean {
  const a = createHash("sha256").update(header ?? "").digest()
  const b = createHash("sha256").update(`Bearer ${secret}`).digest()
  return timingSafeEqual(a, b)
}
