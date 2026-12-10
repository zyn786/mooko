"use client"

import { useLayoutEffect } from "react"

/**
 * Subtle scroll reveal (12px fade-up, once only) for every `.reveal-once` element on the page.
 * Without JS, or with reduced motion, nothing is hidden: the hidden start state only applies
 * once <html> has `data-reveal`, which this sets. Elements already on screen are shown in the
 * same layout pass, so nothing above the fold flickers.
 */
export function RevealOnce() {
  useLayoutEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const els = Array.from(document.querySelectorAll<HTMLElement>(".reveal-once"))
    for (const el of els) {
      if (el.getBoundingClientRect().top < innerHeight) el.dataset.shown = ""
    }
    document.documentElement.dataset.reveal = ""
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          ;(e.target as HTMLElement).dataset.shown = ""
          io.unobserve(e.target)
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    )
    els.filter((el) => !("shown" in el.dataset)).forEach((el) => io.observe(el))
    return () => {
      io.disconnect()
      delete document.documentElement.dataset.reveal
    }
  }, [])
  return null
}
