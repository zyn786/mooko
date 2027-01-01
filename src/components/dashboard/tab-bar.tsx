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
  ReceiptTextIcon,
  UtensilsIcon,
  type LucideIcon,
} from "lucide-react"
import { cn } from "cn"
import { useLiveBadges } from "./live-orders"
import { isNavActive, tabHrefsFor, type NavGroup } from "./nav-config"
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
  badge?: "feedback" | "orders"
}
const TABS: Tab[] = [
  {
    href: "/dashboard",
    label: "Home",
    icon: LayoutDashboardIcon,
    active: { icon: LayoutDashboardIcon, className: "fill-current" },
  },
  {
    href: "/dashboard/orders",
    label: "Orders",
    icon: ReceiptTextIcon,
    active: { icon: ReceiptTextIcon, className: "stroke-[2.75]" },
    badge: "orders",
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

/** 49px row (iOS tab bar height) + safe area; 24px icons, 12px semibold labels (11px at 340px and below; a fixed 12px, not text-xs, which is 13px on phones). Colour follows aria-current / aria-expanded. */
const TAB =
  "group pressable flex min-h-[49px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 pt-1 text-center text-[0.75rem] leading-tight font-semibold break-words text-muted-foreground max-[340px]:text-[11px] aria-[current=page]:text-brand-black aria-expanded:text-brand-black"

/** Icon pill: lime on the current page (aria-current), grey on More while its sheet is open. */
const ICON_BOX =
  "grid h-7 w-14 max-w-full place-items-center rounded-full transition-colors duration-200 group-aria-[current=page]:bg-brand-lime group-aria-expanded:bg-muted motion-reduce:transition-none"

/**
 * iOS-style bottom tab bar for phones/tablets. Shows only the pages this role can
 * open; everything else lives under "More" (the full navigation sheet).
 */
export function TabBar({
  groups,
  badges: loaded = {},
  more,
}: {
  groups: NavGroup[]
  badges?: NavBadges
  /** The navigation sheet, triggered by <MoreTabButton />. */
  more: ReactNode
}) {
  const pathname = usePathname()
  const badges = useLiveBadges(loaded)
  const items = groups.flatMap((g) => g.items)
  const tabs = tabHrefsFor(groups).flatMap((href) => TABS.find((t) => t.href === href) ?? [])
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
                className={TAB}
              >
                <span className="relative max-w-full">
                  <span className={ICON_BOX}>
                    <Icon className={cn("size-6", active && activeGlyph.className)} aria-hidden />
                  </span>
                  {count > 0 ? (
                    <>
                      <span
                        aria-hidden
                        className="absolute -top-0.5 right-1 grid h-4 min-w-4 place-items-center rounded-full bg-destructive px-1 text-[10px] leading-none font-bold text-white tabular-nums ring-2 ring-white"
                      >
                        {count > 9 ? "9+" : count}
                      </span>
                      <span className="sr-only"> ({count} {badge === "orders" ? "new" : "unread"})</span>
                    </>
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
    <button ref={ref} type="button" className={cn(TAB, "w-full", className)} {...props}>
      <span className={ICON_BOX}>
        <EllipsisIcon className="size-6" aria-hidden />
      </span>
      More
    </button>
  )
})
