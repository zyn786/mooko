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
import type { NavGroup, NavIcon } from "./nav-config"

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
}: {
  groups: NavGroup[]
  badges?: NavBadges
  onNavigate?: () => void
}) {
  const pathname = usePathname()
  return (
    <nav aria-label="Dashboard" className="space-y-6">
      {groups.map((group) => (
        <div key={group.label}>
          <p className="px-3 pb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            {group.label}
          </p>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = ICONS[item.icon]
              const active =
                item.href === "/dashboard" ? pathname === item.href : pathname.startsWith(item.href)
              const count = item.badge ? (badges[item.badge] ?? 0) : 0
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                      active
                        ? "bg-brand-black text-white"
                        : "text-foreground/80 hover:bg-sidebar-accent hover:text-foreground",
                    )}
                  >
                    <Icon className={cn("size-4", active && "text-brand-lime")} aria-hidden />
                    <span className="flex-1">{item.label}</span>
                    {count > 0 ? (
                      <span
                        className={cn(
                          "min-w-6 rounded-full px-1.5 text-center text-xs font-bold tabular-nums",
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
