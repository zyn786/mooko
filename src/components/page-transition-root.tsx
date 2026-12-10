import { Suspense } from "react"
import { PageTransitionClient, TransitionLayer } from "./page-transition"
import { PT_KEY } from "./page-transition-key"

/**
 * Server wrapper for the page transition. The inline script runs before paint on a full page load
 * that followed a transition click (plain <a>), setting html[data-pt="load"] so the overlay starts
 * covered and lifts. The client part reads the pathname, so it sits in Suspense; its fallback is
 * the same overlay, so the full-load case works before hydration.
 */
export function PageTransition() {
  const js = `try{var t=+sessionStorage.getItem("${PT_KEY}");sessionStorage.removeItem("${PT_KEY}");if(t&&Date.now()-t<5000&&!matchMedia("(prefers-reduced-motion: reduce)").matches){var d=document.documentElement;d.dataset.pt="load";setTimeout(function(){delete d.dataset.pt},1200)}}catch(e){}`
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: js }} />
      <Suspense fallback={<TransitionLayer phase="idle" />}>
        <PageTransitionClient />
      </Suspense>
    </>
  )
}
