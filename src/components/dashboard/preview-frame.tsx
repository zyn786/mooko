"use client"

/**
 * The guest page inside a phone frame (320px wide — our smallest supported screen).
 * View-only: links inside the preview don't navigate, so it always shows the restaurant page.
 * Framing is same-origin only (see next.config.ts); framed views aren't counted as visits.
 * `version` (the restaurant's updated_at) reloads the frame after each save, so edits show at once.
 */
export function PreviewFrame({ slug, version }: { slug: string; version?: string }) {
  const path = `/b/${slug}`

  return (
    <div className="relative rounded-[46px] bg-brand-black p-2.5 shadow-[0_24px_60px_rgb(17_17_17/0.22)]">
      <span aria-hidden className="absolute top-4 left-1/2 z-10 h-5 w-24 -translate-x-1/2 rounded-full bg-brand-black" />
      <div className="h-[clamp(420px,calc(100dvh-20rem),620px)] w-[320px] overflow-hidden rounded-[36px] bg-background">
        <iframe
          key={`${path}-${version ?? ""}`}
          src={path}
          title="Live preview: restaurant page"
          className="size-full border-0"
          loading="lazy"
          onLoad={(e) => {
            try {
              const frame = e.currentTarget
              const win = frame.contentWindow as (Window & typeof globalThis) | null
              const doc = frame.contentDocument
              if (!win || !doc) return
              // Phone look: hide the scrollbar but keep wheel/touch scrolling. A constructed
              // stylesheet (no inline style on <html>, so no hydration warning; CSP untouched).
              const sheet = new win.CSSStyleSheet()
              sheet.replaceSync("html { scrollbar-width: none; overscroll-behavior: contain; }")
              doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet]
              // View-only: links and buttons that would leave the page do nothing here.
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
          }}
        />
      </div>
    </div>
  )
}
