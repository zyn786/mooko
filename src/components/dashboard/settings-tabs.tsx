"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "cn"

const TABS = [
  { href: "/dashboard/settings", label: "Restaurant" },
  { href: "/dashboard/settings/billing", label: "Subscription" },
  { href: "/dashboard/settings/account", label: "Account" },
  { href: "/dashboard/settings/security", label: "Security" },
]

export function SettingsTabs() {
  const pathname = usePathname()
  return (
    <nav aria-label="Settings sections" className="no-scrollbar -mx-1 mb-6 flex gap-1 overflow-x-auto border-b px-1">
      {TABS.map((t) => {
        const active = pathname === t.href
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "-mb-px inline-flex min-h-11 shrink-0 items-center border-b-2 px-3 text-sm font-medium whitespace-nowrap sm:px-4",
              active ? "border-brand-black text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </Link>
        )
      })}
    </nav>
  )
}
