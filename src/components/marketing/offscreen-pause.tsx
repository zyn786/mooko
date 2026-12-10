"use client"

import { useEffect } from "react"

/** Looping marketing animations: hero phone, ticker, NFC waves, live dots. */
const SELECTOR = ".hp, .ed-ticker, .ed-pulse, svg:has(.ed-nfc-arc)"

/**
 * Perf (2026-12-11): pauses the home page's infinite CSS animations while they are off screen, so
 * the browser stops repainting things nobody can see. It only sets `data-offscreen`; the
 * `animation-play-state: paused` rule lives in globals.css. Paused animations keep their exact
 * position, so the hero phone's synced 16s loop resumes in step. Renders nothing.
 */
export function OffscreenPause() {
  useEffect(() => {
    let els: Element[]
    try {
      els = [...document.querySelectorAll(SELECTOR)]
    } catch {
      els = [...document.querySelectorAll(".hp, .ed-ticker, .ed-pulse")] // no :has() support
    }
    if (!els.length || !("IntersectionObserver" in window)) return
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) e.target.toggleAttribute("data-offscreen", !e.isIntersecting)
      },
      { rootMargin: "120px 0px" },
    )
    els.forEach((el) => io.observe(el))
    return () => {
      io.disconnect()
      els.forEach((el) => el.removeAttribute("data-offscreen"))
    }
  }, [])
  return null
}
