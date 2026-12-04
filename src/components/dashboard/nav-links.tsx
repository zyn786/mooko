"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  ChartLineIcon,
  LayoutDashboardIcon,
  MapPinIcon,
  MessageSquareHeartIcon,
  QrCodeIcon,
  SettingsIcon,
  StoreIcon,
  UsersIcon,
  UtensilsIcon,
  type LucideIcon,
} from "lucide-react"
import { cn } from "cn"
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
  settings: SettingsIcon,
}

export type NavBadges = Partial<Record<"feedback", number>>

export function NavLinks({
  groups,
  badges = {},
  onNavigate,
  collapsible = false,
}: {
  groups: NavGroup[]
  badges?: NavBadges
  onNavigate?: () => void
  /** Sidebar: icons only from 768 to 1023px (labels stay for screen readers), full from 1024px. */
  collapsible?: boolean
}) {
  const pathname = usePathname()
  return (
    <nav aria-label="Dashboard" className="space-y-6">
      {groups.map((group) => (
        <div key={group.label || "main"}>
          {group.label ? (
            <p
              className={cn(
                "px-3 pb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase",
                collapsible && "md:sr-only lg:not-sr-only",
              )}
            >
              {group.label}
            </p>
          ) : null}
          <ul className="space-y-1">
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
                    title={collapsible ? item.label : undefined}
                    className={cn(
                      "pressable relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-base font-medium",
                      collapsible && "md:justify-center md:px-0 lg:justify-start lg:px-3",
                      active ? "bg-brand-black text-white" : "text-foreground/80 hover:bg-sidebar-accent hover:text-foreground",
                    )}
                  >
                    <Icon className={cn("size-5 shrink-0", active && "text-brand-lime")} aria-hidden />
                    <span className={cn("flex-1", collapsible && "md:sr-only lg:not-sr-only")}>{item.label}</span>
                    {count > 0 ? (
                      <span
                        className={cn(
                          "min-w-6 rounded-full px-1.5 text-center text-xs font-bold tabular-nums",
                          active ? "bg-brand-lime text-brand-black" : "bg-brand-black text-white",
                          // Icon-only rail: the count sits on the icon's corner.
                          collapsible && "md:absolute md:top-0.5 md:right-1 lg:static",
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
