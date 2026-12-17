import Image from "next/image"
import { cn } from "cn"

/**
 * Mooko wordmark from /logo/logo.svg (black text, animated lime O's).
 * Height 1em so it scales with surrounding text ("Powered by", headers…).
 * `inverted` for dark backgrounds: invert swaps black→white, hue-rotate(180°)
 * puts the lime back on the wheel after the invert.
 * `still` uses /logo/logo-static.svg (rings fully drawn, no animation) for always-visible chrome.
 */
export function Logo({
  className,
  inverted = false,
  still = false,
  onDark = false,
  eager = false,
}: {
  className?: string
  inverted?: boolean
  still?: boolean
  /** White letters with the true lime rings (logo-white*.svg), for dark backgrounds. Clearer than `inverted`. */
  onDark?: boolean
  /** Load at once with high fetch priority (first-paint logos such as the home intro; it can be the LCP). */
  eager?: boolean
}) {
  const file = `${onDark ? "logo-white" : "logo"}${still ? "-static" : ""}.svg`
  return (
    <Image
      src={`/logo/${file}`}
      alt="Mooko"
      width={512}
      height={146}
      loading={eager ? "eager" : undefined}
      fetchPriority={eager ? "high" : undefined}
      className={cn("h-[1em] w-auto select-none text-2xl", inverted && "invert hue-rotate-180", className)}
    />
  )
}
