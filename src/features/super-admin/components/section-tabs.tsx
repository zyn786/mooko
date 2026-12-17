"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "cn"
import { ADMIN_SECTIONS, isAdminTabActive, type AdminSectionKey } from "../sections"

/**
 * The pages of one Super Admin section as tabs (links: each tab is its own address). `v2Events`
 * shows Event deliveries; `counts` adds a number after a tab's label (new inbox messages).
 */
export function AdminSectionTabs({
  section,
  v2Events = false,
  counts = {},
}: {
  section: AdminSectionKey
  v2Events?: boolean
  counts?: Record<string, number>
}) {
  const pathname = usePathname()
  return (
    <nav aria-label={ADMIN_SECTIONS[section].title} className="no-scrollbar -mx-1 -mt-2 mb-6 flex gap-1 overflow-x-auto border-b px-1">
      {ADMIN_SECTIONS[section].tabs
        .filter((t) => !t.v2Events || v2Events)
        .map((t) => {
          const active = isAdminTabActive(pathname, t.href)
          const count = counts[t.href]
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "-mb-px inline-flex min-h-11 shrink-0 items-center gap-1.5 border-b-2 px-3 text-sm font-semibold whitespace-nowrap sm:px-4",
                active ? "border-brand-black text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {t.label}
              {count ? (
                <span className="rounded-full bg-brand-lime px-1.5 text-xs font-bold text-brand-black tabular-nums">
                  {count}
                  <span className="sr-only"> new</span>
                </span>
              ) : null}
            </Link>
          )
        })}
    </nav>
  )
}
