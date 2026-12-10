"use client"

import { useEffect, useState, useSyncExternalStore, type CSSProperties } from "react"

const KEY = "mooko-intro"
// Perf 2026-12-11: the intro length IS the guest page's LCP on phones, so keep it tight.
const MIN_MS = 1900 // intro plays at least this long: the lime line finishes drawing at ~1.85s
const MAX_MS = 3000 // never keep a guest waiting longer than this, even on slow 4G

/** Render first on /b/[slug]. Marks the visit before paint so repeat visits never flash the intro. */
export function ScanIntroGate() {
  const js = `try{if(sessionStorage.getItem("${KEY}"))document.documentElement.dataset.intro="seen";else sessionStorage.setItem("${KEY}","1")}catch(e){}`
  return <script dangerouslySetInnerHTML={{ __html: js }} />
}

/**
 * Resolves when what the guest sees first is ready: fonts and images near the top decoded. Not the
 * full load event: on slow phones it waited for below-the-fold work and doubled the intro.
 */
function pageReady(): Promise<void> {
  const fonts = (document.fonts?.ready ?? Promise.resolve()).then(() => {})
  const imgs = Promise.all(
    Array.from(document.images)
      .filter((i) => !i.closest(".scan-intro") && i.getBoundingClientRect().top < window.innerHeight * 1.5)
      .map((i) => (i.complete ? Promise.resolve() : i.decode().catch(() => {}))),
  ).then(() => {})
  return Promise.all([fonts, imgs]).then(() => {})
}

// Mooko: read the gate's flag with useSyncExternalStore instead of setState in an effect (lint rule).
// Server snapshot = not seen, so the overlay is in the HTML; CSS hides it before paint on repeat visits.
const noopSubscribe = () => () => {}
// Reduced motion counts as seen: CSS hides the overlay, so its animationend never fires and the
// scroll lock would otherwise stay on until the 6s cap.
const seenSnapshot = () =>
  document.documentElement.dataset.intro === "seen" || matchMedia("(prefers-reduced-motion: reduce)").matches

export function ScanIntro({ name }: { name: string }) {
  const [phase, setPhase] = useState<"in" | "exit" | "done">("in")
  const seen = useSyncExternalStore(noopSubscribe, seenSnapshot, () => false)

  useEffect(() => {
    if (seen) return
    const root = document.documentElement
    root.style.overflow = "hidden" // no scrolling behind the intro
    const exit = () => setPhase((p) => (p === "in" ? "exit" : p))
    const wait = new Promise<void>((r) => setTimeout(r, MIN_MS))
    Promise.all([wait, pageReady()]).then(exit) // minimum time AND page ready
    const cap = setTimeout(exit, MAX_MS)
    return () => {
      clearTimeout(cap)
      root.style.overflow = ""
    }
  }, [seen])

  useEffect(() => {
    if (phase !== "done") return
    const root = document.documentElement
    root.style.overflow = ""
    // Mooko: the gate script only runs on a full page load. Mark the session here too, so coming
    // back from the menu with client-side navigation doesn't play the intro again.
    root.dataset.intro = "seen"
    try {
      sessionStorage.setItem(KEY, "1")
    } catch {}
  }, [phase])
  if (seen || phase === "done") return null

  return (
    <div
      className="scan-intro"
      aria-hidden="true"
      data-phase={phase}
      onClick={() => setPhase((p) => (p === "in" ? "exit" : p))} // tap = skip
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget && e.animationName === "scan-gone") setPhase("done")
      }}
    >
      <div className="scan-intro__inner">
        <span className="si-welcome">Welcome to</span>
        <div className="si-name">
          {name.split(" ").map((word, w, all) => (
            <span className="si-word" key={w}>
              {[...word].map((ch, i) => (
                <span key={i} style={{ "--i": all.slice(0, w).join(" ").length + i + w } as CSSProperties}>
                  {ch}
                </span>
              ))}
            </span>
          ))}
        </div>
        <span className="si-line" />
      </div>
      <span className="scan-intro__skip">Tap to skip</span>
      <span className="si-progress">
        <span />
      </span>
    </div>
  )
}
