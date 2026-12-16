"use client"

import { useCallback, useEffect, useRef } from "react"

/** iPhone 17 screen height in CSS px (402×874; 6.3", 1206×2622 @3x). The page renders at exactly this size. */
const SCREEN_H = 874
/** Space kept under the panel at the bottom of the window. */
const BOTTOM_GAP = 24
/** Below this the page text is too small to judge; short windows still fit down to it. */
const MIN_SCALE = 0.4

const prepared = new WeakSet<Document>()

/** Phone look and view-only behaviour for one loaded document (runs once per document). */
function prepare(frame: HTMLIFrameElement) {
  try {
    const win = frame.contentWindow as (Window & typeof globalThis) | null
    const doc = frame.contentDocument
    if (!win || !doc || doc.readyState !== "complete" || doc.URL === "about:blank" || prepared.has(doc)) return
    prepared.add(doc)
    // Hide the scrollbar but keep wheel/touch scrolling. A constructed stylesheet (no inline
    // style on <html>, so no hydration warning; CSP untouched).
    const sheet = new win.CSSStyleSheet()
    sheet.replaceSync("html { scrollbar-width: none; overscroll-behavior: contain; }")
    doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet]
    // View-only: links that would leave the page do nothing here.
    doc.addEventListener(
      "click",
      (event) => {
        const link = (event.target as Element | null)?.closest?.("a[href]")
        if (link && !link.getAttribute("href")!.startsWith("#")) event.preventDefault()
      },
      true,
    )
  } catch {
    // Not same-origin (shouldn't happen): leave the frame as is.
  }
}

/**
 * The guest page inside an iPhone 17 frame. The page lays out at the real 402×874 screen size;
 * the whole phone is then scaled (`--preview-scale`, set on <html>) to fit the window height,
 * so it matches a real iPhone 17 at any desktop size.
 * View-only: links inside the preview don't navigate, so it always shows the restaurant page.
 * Framing is same-origin only (see next.config.ts); framed views aren't counted as visits.
 * `version` (the restaurant's updated_at) reloads the frame after each save, so edits show at once.
 */
export function PreviewFrame({ slug, version, page = "" }: { slug: string; version?: string; page?: "" | "/menu" }) {
  const path = `/b/${slug}${page}`
  const screenRef = useRef<HTMLDivElement>(null)
  // The frame can finish loading before hydration attaches onLoad (slow devices, Safari):
  // prepare it on mount too if it's already loaded.
  const ref = useCallback((frame: HTMLIFrameElement | null) => {
    if (frame) prepare(frame)
  }, [])

  useEffect(() => {
    const root = document.documentElement
    const fit = () => {
      const screen = screenRef.current
      const panel = screen?.closest("aside")
      if (!screen || !panel) return
      // Measure, don't guess: where the panel starts on the page (below the top bar) and how much
      // of it isn't the screen (bezel, share card). The whole panel then fits the window with no
      // scrolling at the top of the page; once scrolled, it sticks higher and has room to spare.
      const top = panel.getBoundingClientRect().top + window.scrollY
      const besidesScreen = panel.offsetHeight - screen.offsetHeight
      const room = window.innerHeight - top - besidesScreen - BOTTOM_GAP
      const scale = Math.min(1, Math.max(MIN_SCALE, room / SCREEN_H))
      // CSSOM write (not a style attribute), so the strict style CSP still applies.
      root.style.setProperty("--preview-scale", scale.toFixed(3))
    }
    fit()
    window.addEventListener("resize", fit)
    return () => {
      window.removeEventListener("resize", fit)
      root.style.removeProperty("--preview-scale")
    }
  }, [])

  return (
    <div className="relative mx-auto w-fit rounded-[calc(64px*var(--preview-scale,0.75))] bg-brand-black p-2.5">
      <div ref={screenRef} className="relative h-[calc(874px*var(--preview-scale,0.75))] w-[calc(402px*var(--preview-scale,0.75))] overflow-hidden rounded-[calc(54px*var(--preview-scale,0.75))] bg-background">
        <iframe
          ref={ref}
          key={`${path}-${version ?? ""}`}
          src={path}
          title={`Live preview: ${page ? "menu" : "restaurant page"} (iPhone 17 size)`}
          className="h-[874px] w-[402px] origin-top-left scale-(--preview-scale,0.75) border-0"
          loading="lazy"
          onLoad={(e) => prepare(e.currentTarget)}
        />
      </div>
    </div>
  )
}
