"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  ChartLineIcon,
  GiftIcon,
  ChevronRightIcon,
  LayoutDashboardIcon,
  MapPinIcon,
  MessageSquareHeartIcon,
  QrCodeIcon,
  MegaphoneIcon,
  ReceiptTextIcon,
  SettingsIcon,
  StoreIcon,
  UsersIcon,
  UtensilsIcon,
  type LucideIcon,
} from "lucide-react"
import { cn } from "cn"
import { useLiveBadges } from "./live-orders"
import { isNavActive, type NavGroup, type NavIcon } from "./nav-config"

const ICONS: Record<NavIcon, LucideIcon> = {
  overview: LayoutDashboardIcon,
  profile: StoreIcon,
  branches: MapPinIcon,
  menu: UtensilsIcon,
  team: UsersIcon,
  qr: QrCodeIcon,
  feedback: MessageSquareHeartIcon,
  analytics: ChartLineIcon,
  loyalty: GiftIcon,
  orders: ReceiptTextIcon,
  broadcasts: MegaphoneIcon,
  settings: SettingsIcon,
}

export type NavBadges = Partial<Record<"feedback" | "orders", number>>

export function NavLinks({
  groups,
  badges: loaded = {},
  onNavigate,
  exclude,
  variant = "sidebar",
}: {
  groups: NavGroup[]
  badges?: NavBadges
  onNavigate?: () => void
  /** Pages to leave out (the phone "More" sheet skips what the tab bar already shows). */
  exclude?: readonly string[]
  /** "list": iOS inset grouped rows for the phone "More" sheet. */
  variant?: "sidebar" | "list"
}) {
  const pathname = usePathname()
  const badges = useLiveBadges(loaded)
  if (variant === "list") {
    const items = groups.flatMap((g) => g.items).filter((item) => !exclude?.includes(item.href))
    if (!items.length) return null
    return (
      <nav aria-label="More pages">
        <ul className="divide-y overflow-hidden rounded-2xl border bg-white">
          {items.map((item) => {
            const Icon = ICONS[item.icon]
            const active = isNavActive(item, pathname)
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className="pressable flex min-h-14 items-center gap-3 px-4 text-base font-medium hover:bg-muted/40"
                >
                  <span
                    aria-hidden
                    className={cn(
                      "grid size-9 shrink-0 place-items-center rounded-xl",
                      active ? "bg-brand-black text-brand-lime" : "bg-muted text-foreground",
                    )}
                  >
                    <Icon className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    )
  }
  return (
    <nav aria-label="Dashboard" className="space-y-6">
      {groups.map((group) => (
        <div key={group.label}>
          {group.label ? (
            <p className="px-3 pb-2 text-[0.8125rem] font-semibold text-muted-foreground lg:text-xs lg:tracking-wider lg:uppercase">
              {group.label}
            </p>
          ) : null}
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = ICONS[item.icon]
              const active = isNavActive(item, pathname)
              const count = item.badge ? (badges[item.badge] ?? 0) : 0
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "pressable flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium",
                      active ? "bg-brand-black text-white" : "text-foreground/80 hover:bg-sidebar-accent hover:text-foreground",
                    )}
                  >
                    <Icon className={cn("size-4", active && "text-brand-lime")} aria-hidden />
                    <span className="flex-1">{item.label}</span>
                    {count > 0 ? (
                      <span
                        className={cn(
                          "h-5 min-w-[1.25rem] rounded-full px-1.5 text-center text-[0.75rem] leading-5 font-bold tabular-nums",
                          active ? "bg-brand-lime text-brand-black" : "bg-brand-black text-white",
                        )}
                      >
                        {count > 99 ? "99+" : count}
                        <span className="sr-only"> new</span>
                      </span>
                    ) : null}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )
}
