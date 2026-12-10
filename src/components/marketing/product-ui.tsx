import type { ComponentType, ReactNode } from "react"
import { cn } from "cn"

/** Any icon component that takes a className (Lucide icons, WhatsAppIcon). */
export type IconComponent = ComponentType<{ className?: string }>

/*
 * Live-coded product UI pieces for the marketing mockups (owner brief 2026-12-10). Presentational
 * only; callers mark mockups aria-hidden. The hero phone has its own markup (hero-phone.tsx).
 */

/** Black rounded tile with a lime glyph. */
export function IconTile({ icon: Icon, size = "md", round = false }: { icon: IconComponent; size?: "sm" | "md"; round?: boolean }) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center bg-brand-black text-brand-lime",
        size === "sm" ? "size-9" : "size-11",
        round ? "rounded-full" : size === "sm" ? "rounded-xl" : "rounded-2xl",
      )}
    >
      <span aria-hidden className="contents">
        <Icon className={size === "sm" ? "size-4" : "size-5"} />
      </span>
    </span>
  )
}

/** Minimal browser window: three dots and a URL pill. */
export function BrowserFrame({ children, url, dark = false, className }: { children: ReactNode; url: string; dark?: boolean; className?: string }) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-[20px]",
        dark
          ? "bg-[#181818] shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.06)]"
          : "bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_24px_48px_-24px_rgb(17_17_17/0.25)]",
        className,
      )}
    >
      <div className={cn("flex items-center gap-3 px-4 py-2.5", dark ? "border-b border-white/[0.08]" : "border-b border-black/[0.06]")}>
        <span className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <span key={i} className={cn("size-2.5 rounded-full", dark ? "bg-white/15" : "bg-black/10")} />
          ))}
        </span>
        <span
          className={cn(
            "flex-1 truncate rounded-full px-3 py-1 text-center text-[12px]",
            dark ? "bg-white/[0.06] text-white/60" : "bg-[#F7F7F5] text-[#6B6B6B]",
          )}
        >
          {url}
        </span>
        <span className="w-[38px]" />
      </div>
      {children}
    </div>
  )
}

/** Sold-out style switch (presentational). */
export function Switch({ on }: { on: boolean }) {
  return (
    <span className={cn("inline-flex h-6 w-10 shrink-0 rounded-full p-0.5", on ? "bg-brand-lime" : "bg-black/15")}>
      <span className={cn("block size-5 rounded-full shadow-sm", on ? "translate-x-4 bg-brand-black" : "bg-white")} />
    </span>
  )
}
