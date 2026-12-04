"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  CreditCardIcon,
  InboxIcon,
  LinkIcon,
  LayoutDashboardIcon,
  ReceiptTextIcon,
  ScrollTextIcon,
  ShieldCheckIcon,
  StoreIcon,
  TagsIcon,
  type LucideIcon,
} from "lucide-react"
import { cn } from "cn"

// Customers are hidden until V2 (D20).
// `also`: other routes that belong to the same entry (shown as tabs on those pages).
const GROUPS: { label: string; links: { href: string; label: string; icon: LucideIcon; also?: string[] }[] }[] = [
  {
    label: "Platform",
    links: [
      { href: "/super-admin", label: "Overview", icon: LayoutDashboardIcon },
      { href: "/super-admin/inbox", label: "Inbox", icon: InboxIcon },
      { href: "/super-admin/brand-page", label: "Mooko page", icon: LinkIcon },
    ],
  },
  {
    label: "Restaurants",
    links: [
      { href: "/super-admin/restaurants", label: "Restaurants", icon: StoreIcon },
      { href: "/super-admin/categories", label: "Categories", icon: TagsIcon },
    ],
  },
  {
    label: "Billing",
    links: [
      { href: "/super-admin/payments", label: "Payments", icon: ReceiptTextIcon, also: ["/super-admin/payment-settings"] },
      { href: "/super-admin/subscriptions", label: "Subscriptions", icon: CreditCardIcon, also: ["/super-admin/plans"] },
    ],
  },
  {
    label: "Security",
    links: [
      { href: "/super-admin/users", label: "Admins", icon: ShieldCheckIcon },
      { href: "/super-admin/audit-logs", label: "Audit log", icon: ScrollTextIcon },
    ],
  },
]

const matches = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`)

const isActive = (pathname: string, href: string, also: string[] = []) =>
  href === "/super-admin" ? pathname === href : [href, ...also].some((h) => matches(pathname, h))

/** Desktop sidebar (dark) or the mobile tab strip. */
export function AdminNav({ variant = "tabs" }: { variant?: "sidebar" | "tabs" }) {
  const pathname = usePathname()

  if (variant === "sidebar") {
    return (
      <nav aria-label="Super Admin" className="space-y-6">
        {GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-3 pb-2 text-[0.6875rem] font-semibold tracking-wider text-white/50 uppercase">{group.label}</p>
            <ul className="space-y-0.5">
              {group.links.map(({ href, label, icon: Icon, also }) => {
                const active = isActive(pathname, href, also)
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "pressable flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium",
                        active ? "bg-brand-lime text-brand-black" : "text-white/75 hover:bg-white/10 hover:text-white",
                      )}
                    >
                      <Icon className="size-4" aria-hidden />
                      {label}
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

  return (
    <nav aria-label="Super Admin" className="no-scrollbar -mx-1 mb-6 flex gap-1 overflow-x-auto border-b px-1 lg:hidden">
      {GROUPS.flatMap((g) => g.links).map((l) => {
        const active = isActive(pathname, l.href, l.also)
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "-mb-px inline-flex min-h-11 shrink-0 items-center border-b-2 px-3 text-sm font-medium whitespace-nowrap",
              active ? "border-brand-black text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {l.label}
          </Link>
        )
      })}
    </nav>
  )
}
