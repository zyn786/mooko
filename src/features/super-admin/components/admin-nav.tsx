"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "cn"

const LINKS = [
  { href: "/super-admin", label: "Overview" },
  { href: "/super-admin/restaurants", label: "Restaurants" },
  { href: "/super-admin/categories", label: "Categories" },
  { href: "/super-admin/plans", label: "Plans" },
  { href: "/super-admin/users", label: "Admins" },
  { href: "/super-admin/audit-logs", label: "Audit log" },
]

export function AdminNav() {
  const pathname = usePathname()
  return (
    <nav aria-label="Super Admin" className="-mx-1 mb-6 flex gap-1 overflow-x-auto border-b px-1">
      {LINKS.map((l) => {
        const active = l.href === "/super-admin" ? pathname === l.href : pathname.startsWith(l.href)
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
