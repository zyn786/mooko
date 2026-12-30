"use client"

import { useEffect, useRef } from "react"
import { ArrowUpIcon } from "lucide-react"

/** Round "Back to top" button; shows once the guest has scrolled more than 1.2 screens. */
export function BackToTop() {
  const ref = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const button = ref.current
    if (!button) return
    const update = () => {
      button.dataset.show = String(window.scrollY > window.innerHeight * 1.2)
    }
    update()
    window.addEventListener("scroll", update, { passive: true })
    return () => window.removeEventListener("scroll", update)
  }, [])

  return (
    <button
      ref={ref}
      type="button"
      aria-label="Back to top"
      onClick={() =>
        window.scrollTo({
          top: 0,
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        })
      }
      className="pressable pointer-events-none fixed right-[max(1.25rem,calc(50%-31rem))] bottom-[calc(1rem+env(safe-area-inset-bottom))] z-30 grid size-12 translate-y-3 place-items-center rounded-full border bg-white opacity-0 shadow-lg transition-[opacity,translate] duration-200 data-[show=true]:pointer-events-auto data-[show=true]:translate-y-0 data-[show=true]:opacity-100 motion-reduce:transition-none"
    >
      <ArrowUpIcon className="size-5" aria-hidden />
    </button>
  )
}
