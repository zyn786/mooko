"use client"

import { useEffect, useState } from "react"
import { ArrowUpIcon } from "lucide-react"

/** Round "Back to top" button at the end of the bottom bar, once the guest has scrolled a little. */
export function BackToTop() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const update = () => setShow(window.scrollY > 500)
    const frame = requestAnimationFrame(update)
    window.addEventListener("scroll", update, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", update)
    }
  }, [])

  if (!show) return null
  return (
    <button
      type="button"
      aria-label="Back to top"
      onClick={() =>
        window.scrollTo({
          top: 0,
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        })
      }
      className="pop pressable pointer-events-auto ml-auto grid size-12 shrink-0 place-items-center rounded-full border bg-white shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <ArrowUpIcon className="size-5" aria-hidden />
    </button>
  )
}
