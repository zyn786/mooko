"use client"

import { z } from "zod"

// Our CSP forbids eval. Zod 4 probes `new Function` once (caught, then falls back), but
// the browser still reports a CSP violation. jitless skips the probe entirely.
z.config({ jitless: true })

/** Rendered once in the root layout so the setting runs before any client validation. */
export function ZodJitless() {
  return null
}
