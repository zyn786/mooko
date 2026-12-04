"use client"

import { useCallback, useRef } from "react"

/**
 * One id per create attempt (see `@/lib/idempotency`). Repeat submits of the same attempt
 * (double tap, retry after an error) reuse it; call `next()` after a successful create so the
 * following "Add" makes a new row.
 */
export function useRequestId() {
  const ref = useRef<string | null>(null)
  const current = useCallback(() => (ref.current ??= crypto.randomUUID()), [])
  const next = useCallback(() => {
    ref.current = null
  }, [])
  return { current, next }
}
