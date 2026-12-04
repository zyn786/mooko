"use client"

import { useEffect } from "react"

/** How long after a click/tap/key we attribute layout shifts to that interaction. */
const WINDOW_MS = 1000
const MIN_SHIFT = 0.001

type LayoutShiftEntry = PerformanceEntry & {
  value: number
  hadRecentInput: boolean
  sources?: { node?: Node | null; previousRect: DOMRectReadOnly; currentRect: DOMRectReadOnly }[]
}

function describe(node: Node | null | undefined) {
  if (!node || node.nodeType !== Node.ELEMENT_NODE) return "(text)"
  const el = node as Element
  const id = el.id ? `#${el.id}` : ""
  const cls = typeof el.className === "string" && el.className ? `.${el.className.trim().split(/\s+/).slice(0, 3).join(".")}` : ""
  return `${el.tagName.toLowerCase()}${id}${cls}`
}

/**
 * Development only: logs every layout shift that happens within 1s of a click, tap or key
 * press, with the elements that moved, so click-triggered drift is easy to spot. Post-click
 * shifts should be 0. In production builds this is a no-op and the code is dropped.
 */
function LayoutShiftLoggerImpl() {
  useEffect(() => {
    if (typeof PerformanceObserver === "undefined") return
    let lastInput = 0
    let lastTarget = ""
    const onInput = (e: Event) => {
      lastInput = performance.now()
      lastTarget = describe(e.target as Node)
    }
    window.addEventListener("pointerdown", onInput, true)
    window.addEventListener("keydown", onInput, true)

    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as LayoutShiftEntry[]) {
        if (entry.startTime - lastInput > WINDOW_MS) continue
        // Sub-pixel text reflows (< 0.001) are invisible; only report shifts a person could see.
        if (entry.value < MIN_SHIFT) continue
        console.warn(
          `[layout-shift] ${entry.value.toFixed(4)} after interacting with ${lastTarget}`,
          (entry.sources ?? []).map((s) => ({
            node: describe(s.node),
            from: `${Math.round(s.previousRect.x)},${Math.round(s.previousRect.y)} ${Math.round(s.previousRect.width)}x${Math.round(s.previousRect.height)}`,
            to: `${Math.round(s.currentRect.x)},${Math.round(s.currentRect.y)} ${Math.round(s.currentRect.width)}x${Math.round(s.currentRect.height)}`,
          })),
        )
      }
    })
    try {
      observer.observe({ type: "layout-shift", buffered: false })
    } catch {
      // Browser without Layout Instability API (Safari, Firefox): nothing to log.
    }
    return () => {
      observer.disconnect()
      window.removeEventListener("pointerdown", onInput, true)
      window.removeEventListener("keydown", onInput, true)
    }
  }, [])
  return null
}

function Noop() {
  return null
}

/** `process.env.NODE_ENV` is inlined at build time, so production bundles keep only `Noop`. */
export const LayoutShiftLogger = process.env.NODE_ENV === "development" ? LayoutShiftLoggerImpl : Noop
