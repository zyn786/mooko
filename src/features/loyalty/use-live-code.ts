"use client"

import { useCallback, useEffect, useState } from "react"
import type { CounterCode } from "@/lib/engines/loyalty"
import { counterCodeAction } from "./actions"

/** Codes live 5 minutes; a new one comes before that, and whenever the guest returns to the tab. */
const REFRESH_MS = 4.5 * 60 * 1000

export type LiveCode = { code: CounterCode | null; error: string | null; retry: () => void }

/**
 * The code the counter scans, only while it is on screen. A new code replaces the last one, so the
 * page keeps a single one and shows it in both places. `version` changes when the card does: one
 * code gives one stamp, so the next stamp needs a new one.
 */
export function useLiveCode(slug: string, on: boolean, version: string): LiveCode {
  const [code, setCode] = useState<CounterCode | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async (stale: () => boolean = () => false) => {
    const result = await counterCodeAction({ slug }).catch(() => null)
    if (stale()) return
    if (result?.ok && result.data) {
      setCode(result.data)
      setError(null)
      return
    }
    // Never leave an old code up: staff would scan it in vain.
    setCode(null)
    setError(result && !result.ok ? result.error : "Couldn't load your code. Check your connection.")
  }, [slug])

  useEffect(() => {
    if (!on) return
    let timer: ReturnType<typeof setTimeout> | undefined
    let stopped = false
    const next = async () => {
      clearTimeout(timer)
      await load(() => stopped)
      if (!stopped) timer = setTimeout(next, REFRESH_MS)
    }
    // From a timer, like the later ones.
    timer = setTimeout(next, 0)
    const onReturn = () => {
      if (document.visibilityState === "visible") void next()
    }
    document.addEventListener("visibilitychange", onReturn)
    window.addEventListener("online", onReturn)
    return () => {
      stopped = true
      clearTimeout(timer)
      document.removeEventListener("visibilitychange", onReturn)
      window.removeEventListener("online", onReturn)
      // Used up or soon out of date: never shown again, not even while the next one loads.
      setCode(null)
      setError(null)
    }
  }, [on, version, load])

  return {
    code,
    error,
    retry: () => {
      setError(null)
      void load()
    },
  }
}
