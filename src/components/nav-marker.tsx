"use client"

import { useEffect } from "react"

/**
 * Marks the document once the app has hydrated. Page-entry slides (`push-in`) only run
 * after this, i.e. on in-app navigation — a fresh load (a guest scanning a QR code) paints
 * the page in place immediately instead of sliding it in from off-screen.
 */
export function NavMarker() {
  useEffect(() => {
    document.documentElement.dataset.navigated = ""
  }, [])
  return null
}
