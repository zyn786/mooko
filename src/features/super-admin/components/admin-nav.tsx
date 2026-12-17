"use client"

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboardIcon,
  MenuIcon,
  ReceiptTextIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  StoreIcon,
  type LucideIcon,
} from "lucide-react"
import { cn } from "cn"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

// Customers are hidden until V2 (D20).
// `also`: the other pages of that section (its tabs), which keep the entry highlighted.
type NavLink = { href: string; label: string; icon: LucideIcon; also?: string[]; badge?: "inbox" }
type Group = { label: string; links: NavLink[] }

/** Read on the server (layout) and passed down: this is a client component. */
export type AdminNavFlags = { v2Events: boolean; inboxNew: number }

/**
 * Five entries (UX audit Step 15, 2026-12-18), each a section with tabs (features/super-admin/
 * sections.ts). Addresses are unchanged.
 */
const GROUPS: Group[] = [
  {
    label: "",
    links: [
      { href: "/super-admin", label: "Overview", icon: LayoutDashboardIcon, also: ["/super-admin/inbox"], badge: "inbox" },
      { href: "/super-admin/restaurants", label: "Restaurants", icon: StoreIcon },
      {
        href: "/super-admin/payments",
        label: "Billing",
        icon: ReceiptTextIcon,
        also: ["/super-admin/payment-settings", "/super-admin/subscriptions", "/super-admin/plans"],
      },
      { href: "/super-admin/brand-page", label: "Platform settings", icon: SlidersHorizontalIcon, also: ["/super-admin/categories"] },
      {
        href: "/super-admin/users",
        label: "Security",
        icon: ShieldCheckIcon,
        also: ["/super-admin/audit-logs", "/super-admin/events"],
      },
    ],
  },
]

const badgeFor = (link: NavLink, flags: AdminNavFlags) => (link.badge === "inbox" && flags.inboxNew > 0 ? flags.inboxNew : null)

const matches = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`)

const isActive = (pathname: string, href: string, also: string[] = []) =>
  (href === "/super-admin" ? pathname === href : matches(pathname, href)) || also.some((h) => matches(pathname, h))
/** Grouped links on black: the desktop sidebar and the phone drawer share it. */
function GroupedLinks({ flags, onNavigate }: { flags: AdminNavFlags; onNavigate?: () => void }) {
  const pathname = usePathname()
  return (
    <nav aria-label="Super Admin" className="space-y-6">
      {GROUPS.map((group) => (
        <div key={group.label}>
          {group.label ? (
            <p className="px-3 pb-2 text-xs font-semibold tracking-wider text-white/60 uppercase">{group.label}</p>
          ) : null}
          <ul className="space-y-0.5">
            {group.links.map((link) => {
              const { href, label, icon: Icon, also } = link
              const active = isActive(pathname, href, also)
              const badge = badgeFor(link, flags)
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "pressable flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium",
                      active ? "bg-brand-lime text-brand-black" : "text-white/75 hover:bg-white/10 hover:text-white",
                    )}
                  >
                    <Icon className="size-4" aria-hidden />
                    <span className="flex-1">{label}</span>
                    {badge ? (
                      <span
                        className={cn(
                          "rounded-full px-2 text-xs font-bold tabular-nums",
                          active ? "bg-brand-black text-white" : "bg-brand-lime text-brand-black",
                        )}
                      >
                        {badge}
                        <span className="sr-only"> new {badge === 1 ? "message" : "messages"}</span>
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

/** Desktop (≥1024px): full sidebar. */
export function AdminNav({ flags }: { flags: AdminNavFlags }) {
  return <GroupedLinks flags={flags} />
}

/** Tablets (768–1023px): icon rail with a tooltip per link; groups split by hairlines. */
export function AdminRail({ flags }: { flags: AdminNavFlags }) {
  const pathname = usePathname()
  return (
    <nav aria-label="Super Admin" className="flex flex-col items-center gap-3">
      {GROUPS.map((group, i) => (
        <ul key={group.label} className={cn("flex flex-col items-center gap-1", i > 0 && "border-t border-white/10 pt-3")}>
          {group.links.map((link) => {
            const { href, label, icon: Icon, also } = link
            const active = isActive(pathname, href, also)
            const badge = badgeFor(link, flags)
            const name = badge ? `${label}, ${badge} new ${badge === 1 ? "message" : "messages"}` : label
            return (
              <li key={href}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Link
                      href={href}
                      aria-label={name}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "pressable relative grid size-11 place-items-center rounded-xl",
                        active ? "bg-brand-lime text-brand-black" : "text-white/75 hover:bg-white/10 hover:text-white",
                      )}
                    >
                      <Icon className="size-5" aria-hidden />
                      {badge ? <span aria-hidden className="absolute top-2 right-2 size-2 rounded-full bg-brand-lime ring-2 ring-brand-black" /> : null}
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent side="right">{name}</TooltipContent>
                </Tooltip>
              </li>
            )
          })}
        </ul>
      ))}
    </nav>
  )
}

/** Phones (<768px): menu button opening a dark drawer with search, the grouped links and the footer. */
export function AdminDrawer({ flags, header, footer }: { flags: AdminNavFlags; header?: ReactNode; footer?: ReactNode }) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label="Open menu"
          className="pressable grid size-11 place-items-center rounded-xl text-white hover:bg-white/10"
        >
          <MenuIcon className="size-5" aria-hidden />
        </button>
      </SheetTrigger>
      <SheetContent
        side="left"
        // The search form navigates away: close the drawer on submit, like on a link tap.
        onSubmit={close}
        className="w-[min(20rem,85vw)] gap-0 overflow-y-auto border-white/10 bg-brand-black p-0 text-white [&>button]:text-white"
      >
        <SheetHeader className="space-y-4 border-b border-white/10 p-4">
          <SheetTitle className="sr-only">Super Admin menu</SheetTitle>
          {header}
        </SheetHeader>
        <div className="flex-1 p-3">
          <GroupedLinks flags={flags} onNavigate={close} />
        </div>
        {footer ? (
          <div className="border-t border-white/10 p-3" onClick={(e) => (e.target as Element).closest("a[href]") && close()}>
            {footer}
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  )
}
