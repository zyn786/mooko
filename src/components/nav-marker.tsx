"use client"

import { useLayoutEffect, useRef } from "react"
import { usePathname } from "next/navigation"

/**
 * Marks the document once the visitor has moved to another page inside the app. Page-entry slides
 * (`push-in`) only run after this: a fresh load or a reload paints the page in place.
 *
 * It waits for the address to change, not for hydration: the menu arrives after hydration, so it used
 * to slide in from the side on every reload. Before paint, so the first slide isn't missed.
 */
export function NavMarker() {
  const pathname = usePathname()
  const first = useRef(pathname)
  useLayoutEffect(() => {
    if (pathname === first.current) return
    const root = document.documentElement
    root.dataset.navigated = ""
    delete root.dataset.reload // entrances run again (keep-place.tsx)
  }, [pathname])
  return null
}
