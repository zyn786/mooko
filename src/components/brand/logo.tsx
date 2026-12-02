import Image from "next/image"
import { cn } from "cn"

/**
 * Mooko wordmark from /logo/logo.svg (black text, animated lime O's).
 * Height 1em so it scales with surrounding text ("Powered by", headers…).
 * `inverted` for dark backgrounds: invert swaps black→white, hue-rotate(180°)
 * puts the lime back on the wheel after the invert.
 */
export function Logo({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <Image
      src="/logo/logo.svg"
      alt="Mooko"
      width={512}
      height={146}
      className={cn("h-[1em] w-auto select-none text-2xl", inverted && "invert hue-rotate-180", className)}
    />
  )
}
