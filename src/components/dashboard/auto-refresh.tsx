"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

/**
 * Keeps a server-rendered page current: re-fetches its server data every `intervalMs`
 * while the tab is visible, and right away when the owner comes back to the tab.
 * Client state (open dialogs, typed text) survives a refresh. Renders nothing.
 */
export function AutoRefresh({ intervalMs = 15_000 }: { intervalMs?: number }) {
  const router = useRouter()

  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined
    const start = () => {
      clearInterval(timer)
      timer = setInterval(() => router.refresh(), intervalMs)
    }
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        router.refresh()
        start()
      } else clearInterval(timer)
    }
    if (document.visibilityState === "visible") start()
    document.addEventListener("visibilitychange", onVisibility)
    return () => {
      clearInterval(timer)
      document.removeEventListener("visibilitychange", onVisibility)
    }
  }, [router, intervalMs])

  return null
}
