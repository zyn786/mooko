import { cheerMascot, showMascot } from "@/components/mascot/engine"
import { cldUrl } from "@/lib/cloudinary-url"

/**
 * The dish's photo drops into the order button (`[data-order-button]`) and Mooko watches it go.
 * Decoration only: the count on the button says the same.
 */
export function flyDish(from: Element | null | undefined, imageUrl: string | null) {
  const start = from?.getBoundingClientRect()
  // The button may only appear with this first dish.
  requestAnimationFrame(() => {
    const target = document.querySelector<HTMLElement>("[data-order-button]")
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (!target || !start?.width || !imageUrl || still) {
      cheerMascot(5, "check")
      return
    }
    const end = target.getBoundingClientRect()
    const x = start.left + start.width / 2
    const y = start.top + start.height / 2
    const dx = end.left + 40 - x
    const dy = end.top + 24 - y
    const img = new Image()
    img.src = cldUrl(imageUrl, { width: 112, height: 112 })
    img.alt = ""
    img.className = "pointer-events-none fixed z-50 size-12 rounded-full object-cover shadow-lg"
    Object.assign(img.style, { left: `${x - 24}px`, top: `${y - 24}px` })
    document.body.append(img)
    navigator.vibrate?.(8)

    const watch = () => {
      if (!img.isConnected) return
      const box = img.getBoundingClientRect()
      showMascot(box.left + box.width / 2, box.top + box.height / 2)
      requestAnimationFrame(watch)
    }
    watch()
    img.animate(
      [
        { transform: "none" },
        { transform: `translate(${dx * 0.4}px, ${dy * 0.25 - 50}px) scale(1.1)`, offset: 0.35 },
        { transform: `translate(${dx}px, ${dy}px) scale(.3)`, opacity: 0.4 },
      ],
      { duration: 480, easing: "cubic-bezier(.4, 0, .7, 1)" },
    ).onfinish = () => {
      img.remove()
      target.animate([{ transform: "scale(1)" }, { transform: "scale(1.05)" }, { transform: "scale(1)" }], 220)
      cheerMascot(5, "check")
    }
  })
}
