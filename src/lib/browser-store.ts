"use client"

import { useCallback, useSyncExternalStore } from "react"

/*
 * A string kept in this tab's sessionStorage or this browser's localStorage, read with
 * useSyncExternalStore: the server and the first client render see `fallback`, then the stored
 * value. Writes notify every hook using the same key (and other tabs, for localStorage).
 */

const listeners = new Set<() => void>()
// Used when the browser refuses storage (some private modes): kept for this page view only.
const memory = new Map<string, string>()

function subscribe(onChange: () => void) {
  listeners.add(onChange)
  window.addEventListener("storage", onChange)
  return () => {
    listeners.delete(onChange)
    window.removeEventListener("storage", onChange)
  }
}

export function useStoredString(
  area: "session" | "local",
  key: string,
  fallback: string,
): [string, (value: string | null) => void] {
  const storage = () => (area === "session" ? window.sessionStorage : window.localStorage)
  const value = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return storage().getItem(key) ?? fallback
      } catch {
        return memory.get(key) ?? fallback
      }
    },
    () => fallback,
  )
  const set = useCallback(
    (next: string | null) => {
      try {
        const s = area === "session" ? window.sessionStorage : window.localStorage
        if (next === null) s.removeItem(key)
        else s.setItem(key, next)
      } catch {
        if (next === null) memory.delete(key)
        else memory.set(key, next)
      }
      for (const l of listeners) l()
    },
    [area, key],
  )
  return [value, set]
}
