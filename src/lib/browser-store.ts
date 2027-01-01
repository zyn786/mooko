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

type Area = "session" | "local"

function write(area: Area, key: string, next: string | null) {
  try {
    const s = area === "session" ? window.sessionStorage : window.localStorage
    if (next === null) s.removeItem(key)
    else s.setItem(key, next)
  } catch {
    if (next === null) memory.delete(key)
    else memory.set(key, next)
  }
  for (const l of listeners) l()
}

/** One value in localStorage, outside a component's render. */
export function updateStoredString(key: string, change: (value: string | null) => string) {
  let value: string | null
  try {
    value = window.localStorage.getItem(key)
  } catch {
    value = memory.get(key) ?? null
  }
  write("local", key, change(value))
}

/** Every localStorage value whose key starts with `prefix`, as JSON: [rest of the key, value][]. */
export function readStoredPrefix(prefix: string): string {
  let all: [string, string][]
  try {
    all = Object.entries(window.localStorage)
  } catch {
    all = [...memory]
  }
  return JSON.stringify(
    all
      .filter(([k]) => k.startsWith(prefix))
      .map(([k, v]) => [k.slice(prefix.length), v])
      .sort(([a], [b]) => (a < b ? -1 : 1)),
  )
}

export function useStoredPrefix(prefix: string): string {
  return useSyncExternalStore(
    subscribe,
    () => readStoredPrefix(prefix),
    () => "[]",
  )
}

export function useStoredString(
  area: Area,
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
  const set = useCallback((next: string | null) => write(area, key, next), [area, key])
  return [value, set]
}
