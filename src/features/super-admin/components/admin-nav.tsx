"use client"

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  ActivityIcon,
  CreditCardIcon,
  InboxIcon,
  LinkIcon,
  LayoutDashboardIcon,
  MenuIcon,
  ReceiptTextIcon,
  ScrollTextIcon,
  ShieldCheckIcon,
  StoreIcon,
  TagsIcon,
  type LucideIcon,
} from "lucide-react"
import { cn } from "cn"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

// Customers are hidden until V2 (D20).
// `also`: other routes that belong to the same entry (shown as tabs on those pages).
type Group = { label: string; links: { href: string; label: string; icon: LucideIcon; also?: string[] }[] }

/** Flags read on the server (layout) and passed down: this is a client component. */
export type AdminNavFlags = { v2Events: boolean }

const EVENTS_LINK = { href: "/super-admin/events", label: "Event deliveries", icon: ActivityIcon }

function groupsFor(flags: AdminNavFlags): Group[] {
  if (!flags.v2Events) return GROUPS
  return GROUPS.map((g) => (g.label === "Platform" ? { ...g, links: [...g.links, EVENTS_LINK] } : g))
}

const GROUPS: Group[] = [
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

/** Grouped links on black: the desktop sidebar and the phone drawer share it. */
function GroupedLinks({ flags, onNavigate }: { flags: AdminNavFlags; onNavigate?: () => void }) {
  const pathname = usePathname()
  return (
    <nav aria-label="Super Admin" className="space-y-6">
      {groupsFor(flags).map((group) => (
        <div key={group.label}>
          <p className="px-3 pb-2 text-xs font-semibold tracking-wider text-white/60 uppercase">{group.label}</p>
          <ul className="space-y-0.5">
            {group.links.map(({ href, label, icon: Icon, also }) => {
              const active = isActive(pathname, href, also)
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

/** Desktop (≥1024px): full sidebar. */
export function AdminNav({ flags }: { flags: AdminNavFlags }) {
  return <GroupedLinks flags={flags} />
}

/** Tablets (768–1023px): icon rail with a tooltip per link; groups split by hairlines. */
export function AdminRail({ flags }: { flags: AdminNavFlags }) {
  const pathname = usePathname()
  return (
    <nav aria-label="Super Admin" className="flex flex-col items-center gap-3">
      {groupsFor(flags).map((group, i) => (
        <ul key={group.label} className={cn("flex flex-col items-center gap-1", i > 0 && "border-t border-white/10 pt-3")}>
          {group.links.map(({ href, label, icon: Icon, also }) => {
            const active = isActive(pathname, href, also)
            return (
              <li key={href}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Link
                      href={href}
                      aria-label={label}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "pressable grid size-11 place-items-center rounded-xl",
                        active ? "bg-brand-lime text-brand-black" : "text-white/75 hover:bg-white/10 hover:text-white",
                      )}
                    >
                      <Icon className="size-5" aria-hidden />
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent side="right">{label}</TooltipContent>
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
