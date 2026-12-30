import type { CSSProperties } from "react"
import { toast } from "sonner"

const PILL = {
  "--normal-bg": "#111111",
  "--normal-text": "#ffffff",
  "--normal-border": "rgb(255 255 255 / 0.2)",
  "--border-radius": "999px",
  width: "fit-content",
  marginInline: "auto",
  right: 0,
  left: 0,
  // The toast library sets its own font, so name ours.
  fontFamily: "var(--font-inter), sans-serif",
  fontSize: "0.9375rem",
  fontWeight: 600,
} as CSSProperties

/** The guest page's one-line message: a black pill at the top. One at a time. */
export function guestToast(message: string) {
  // On phones the toast library starts its full-width list 16px in, so centre the pill again.
  toast(message, { id: "guest", duration: 2500, style: PILL, className: "max-[600px]:-translate-x-4" })
}
