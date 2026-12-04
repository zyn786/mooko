"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "cn"

/* Pages that share one Super Admin nav entry, shown as tabs inside the section. */
export const ADMIN_SECTIONS = {
  payments: [
    { href: "/super-admin/payments", label: "Verifications" },
    { href: "/super-admin/payment-settings", label: "Payment methods" },
  ],
  subscriptions: [
    { href: "/super-admin/subscriptions", label: "Subscriptions" },
    { href: "/super-admin/plans", label: "Plans" },
  ],
} as const

export function AdminSectionTabs({ section }: { section: keyof typeof ADMIN_SECTIONS }) {
  const pathname = usePathname()
  return (
    <nav aria-label="Section" className="no-scrollbar -mx-1 -mt-2 mb-6 flex gap-1 overflow-x-auto border-b px-1">
      {ADMIN_SECTIONS[section].map((t) => {
        const active = pathname === t.href || pathname.startsWith(`${t.href}/`)
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "-mb-px inline-flex min-h-11 shrink-0 items-center border-b-2 px-3 text-sm font-semibold whitespace-nowrap sm:px-4",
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
