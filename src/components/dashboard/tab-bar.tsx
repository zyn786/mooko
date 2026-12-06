"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from "react"
import {
  EllipsisIcon,
  LayoutDashboardIcon,
  MessageSquareHeartIcon,
  MessageSquareIcon,
  QrCodeIcon,
  UtensilsIcon,
  type LucideIcon,
} from "lucide-react"
import { cn } from "cn"
import { isNavActive, type NavGroup } from "./nav-config"
import type { NavBadges } from "./nav-links"

/**
 * `active` is the selected-state glyph, like SF Symbols' ".fill" variants. Lucide has no filled
 * set, so shapes with enclosed areas are filled, the feedback bubble becomes a solid bubble, and
 * line-only glyphs (utensils) get a heavier stroke.
 */
type Tab = {
  href: string
  label: string
  icon: LucideIcon
  active: { icon: LucideIcon; className: string }
  badge?: "feedback"
}
const TABS: Tab[] = [
  {
    href: "/dashboard",
    label: "Home",
    icon: LayoutDashboardIcon,
    active: { icon: LayoutDashboardIcon, className: "fill-current" },
  },
  { href: "/dashboard/menu", label: "Menu", icon: UtensilsIcon, active: { icon: UtensilsIcon, className: "stroke-[2.75]" } },
  { href: "/dashboard/qr", label: "QR & NFC", icon: QrCodeIcon, active: { icon: QrCodeIcon, className: "fill-current" } },
  {
    href: "/dashboard/feedback",
    label: "Feedback",
    icon: MessageSquareHeartIcon,
    active: { icon: MessageSquareIcon, className: "fill-current" },
    badge: "feedback",
  },
]

/** Pages the tab bar shows itself; the "More" sheet leaves them out. */
export const TAB_HREFS = TABS.map((t) => t.href)

/** 49px row (iOS tab bar height) + safe area; 24px icons, 12px semibold labels. */
const TAB =
  "pressable flex min-h-[49px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 pt-1 text-center text-[min(0.75rem,15px)] leading-tight font-semibold break-words"

/**
 * iOS-style bottom tab bar for phones/tablets. Shows only the pages this role can
 * open; everything else lives under "More" (the full navigation sheet).
 */
export function TabBar({
  groups,
  badges = {},
  more,
}: {
  groups: NavGroup[]
  badges?: NavBadges
  /** The navigation sheet, triggered by <MoreTabButton />. */
  more: ReactNode
}) {
  const pathname = usePathname()
  const items = groups.flatMap((g) => g.items)
  const allowed = new Set(items.map((i) => i.href))
  const tabs = TABS.filter((t) => allowed.has(t.href))
  if (!tabs.length) return null

  return (
    <nav
      aria-label="Quick navigation"
      className="fixed inset-x-0 bottom-0 z-30 print:hidden border-t border-border bg-white pb-[max(0.25rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      <ul className="mx-auto flex max-w-[512px] items-stretch px-[8px]">
        {tabs.map(({ href, label, icon, active: activeGlyph, badge }) => {
          const active = isNavActive(items.find((i) => i.href === href) ?? { href }, pathname)
          const count = badge ? (badges[badge] ?? 0) : 0
          const Icon = active ? activeGlyph.icon : icon
          return (
            <li key={href} className="flex min-w-0 flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(TAB, active ? "text-brand-black" : "text-muted-foreground")}
              >
                <span className="relative max-w-full">
                  <span className="grid h-[26px] w-[44px] max-w-full place-items-center">
                    <Icon className={cn("size-6", active && activeGlyph.className)} aria-hidden />
                  </span>
                  {count > 0 ? (
                    <span className="absolute -top-1 right-0 h-5 min-w-[1.25rem] rounded-full bg-brand-black px-[4px] text-center text-[0.75rem] leading-5 font-bold text-white tabular-nums">
                      {count > 99 ? "99+" : count}
                      <span className="sr-only"> new</span>
                    </span>
                  ) : null}
                </span>
                {label}
              </Link>
            </li>
          )
        })}
        <li className="flex min-w-0 flex-1">{more}</li>
      </ul>
    </nav>
  )
}

/** "More" tab; used as the navigation sheet's trigger (forwards ref/props for asChild). */
export const MoreTabButton = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<"button">>(function MoreTabButton(
  { className, ...props },
  ref,
) {
  return (
    <button ref={ref} type="button" className={cn(TAB, "w-full text-muted-foreground", className)} {...props}>
      <span className="grid h-[26px] w-[44px] max-w-full place-items-center">
        <EllipsisIcon className="size-6" aria-hidden />
      </span>
      More
    </button>
  )
})
