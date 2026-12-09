import type { SocialPlatform } from "../schemas"

/** Simple monochrome glyphs (currentColor). Decorative: links carry text labels. */
export function SocialIcon({
  platform,
  className = "size-5",
  size,
}: {
  platform: SocialPlatform
  className?: string
  /** Explicit width/height attributes, so the glyph keeps its size even without the class. */
  size?: number
}) {
  const common = {
    className,
    ...(size ? { width: size, height: size } : {}),
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  }
  switch (platform) {
    case "instagram":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
        </svg>
      )
    case "facebook":
      return (
        <svg {...common}>
          <path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8.5a.5.5 0 0 1 .5-.5Z" />
        </svg>
      )
    case "tiktok":
      return (
        <svg {...common}>
          <path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5" />
          <path d="M14 3c.5 2.5 2.5 4.5 5 4.8" />
        </svg>
      )
    case "youtube":
      return (
        <svg {...common}>
          <rect x="2.5" y="5" width="19" height="14" rx="4" />
          <path d="m10 9 5 3-5 3V9Z" fill="currentColor" />
        </svg>
      )
    case "whatsapp":
      return (
        <svg {...common}>
          <path d="M3.5 20.5 5 16a8.5 8.5 0 1 1 3.2 3.2Z" />
          <path d="M9 9.5c.3 2.3 2.2 4.2 4.5 4.5l1-1.2 1.8.8-.4 1.6c-3.6.2-7-3.2-6.8-6.8l1.6-.4.8 1.8Z" />
        </svg>
      )
  }
}
