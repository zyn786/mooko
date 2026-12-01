"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

const MIN_DISTANCE = 80 // px of horizontal travel
const MAX_DURATION = 700 // ms; slower drags are scrolling/reading, not a swipe
const EDGE = 24 // px; leave the screen edges to the browser's own back/forward gestures

/**
 * Horizontal swipe navigation on the restaurant page (touch only):
 * swipe left → `left` (the menu slides in from the right), swipe right → `right`.
 * Ignored inside horizontal scrollers, dialogs/sheets and form fields, and for
 * mostly-vertical drags, so normal scrolling is never hijacked.
 */
export function SwipeNav({ left, right }: { left?: string; right?: string }) {
  const router = useRouter()

  useEffect(() => {
    if (left) router.prefetch(left)
    if (right) router.prefetch(right)
    let start: { x: number; y: number; t: number } | null = null

    function onStart(e: TouchEvent) {
      const touch = e.touches[0]
      const target = e.target as Element | null
      const width = document.documentElement.clientWidth
      if (
        e.touches.length !== 1 ||
        !touch ||
        touch.clientX < EDGE ||
        touch.clientX > width - EDGE ||
        target?.closest("[role=dialog], input, textarea, select, .no-scrollbar, [data-no-swipe]")
      ) {
        start = null
        return
      }
      start = { x: touch.clientX, y: touch.clientY, t: performance.now() }
    }

    function onEnd(e: TouchEvent) {
      const touch = e.changedTouches[0]
      if (!start || !touch) return
      const dx = touch.clientX - start.x
      const dy = touch.clientY - start.y
      const quick = performance.now() - start.t < MAX_DURATION
      start = null
      if (!quick || Math.abs(dx) < MIN_DISTANCE || Math.abs(dx) < Math.abs(dy) * 2) return
      if (dx < 0 && left) router.push(left)
      if (dx > 0 && right) router.push(right)
    }

    document.addEventListener("touchstart", onStart, { passive: true })
    document.addEventListener("touchend", onEnd, { passive: true })
    return () => {
      document.removeEventListener("touchstart", onStart)
      document.removeEventListener("touchend", onEnd)
    }
  }, [left, right, router])

  return null
}
