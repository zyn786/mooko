import { Logo } from "@/components/brand/logo"

const KEY = "mooko-site-intro"

/**
 * Home page intro, first visit of a session only (~1.3s; styles in editorial.css `.ed-intro`):
 * the static logo rises out of a mask, a tagline and a 00→100 counter run along
 * the bottom with a lime progress hairline, the content lifts away, then a two-layer wipe (black,
 * then lime) reveals the page and the hero animates in.
 *
 * The inline script runs before paint and sets html[data-site-intro="play"]; without it (repeat
 * visits, reduced motion, no JS) the overlay is display:none. The attribute is removed after 7s,
 * so client-side navigation back to "/" does not replay it. The overlay never blocks input
 * (pointer-events: none) and is aria-hidden.
 */
export function SiteIntro() {
  const js = `try{if(!document.documentElement.dataset.pt&&!matchMedia("(prefers-reduced-motion: reduce)").matches&&!sessionStorage.getItem("${KEY}")){var d=document.documentElement;d.dataset.siteIntro="play";sessionStorage.setItem("${KEY}","1");setTimeout(function(){delete d.dataset.siteIntro},7000)}}catch(e){}`
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: js }} />
      <div className="ed-intro" aria-hidden>
        <div className="ed-intro-lime" />
        <div className="ed-intro-panel">
          <div className="ed-intro-center">
            <div className="ed-intro-mask">
              <div className="ed-intro-logo">
                <Logo onDark still eager className="h-auto w-full" />
              </div>
            </div>
          </div>
          <div className="ed-intro-foot">
            <span className="ed-intro-tag">One tap. Everything connected.</span>
            <span className="ed-intro-count" />
          </div>
          <div className="ed-intro-progress" />
        </div>
      </div>
    </>
  )
}
