import type { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import { Suspense } from "react"
import { LayoutGridIcon, LogOutIcon, SearchIcon } from "lucide-react"
import { PageSkeleton } from "@/components/dashboard/page-states"
import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { SignOutButton } from "@/components/pwa/sign-out-button"
import { TooltipProvider } from "@/components/ui/tooltip"
import { ZodJitless } from "@/components/zod-jitless"
import { isV2Enabled } from "@/config/flags"
import { AdminDrawer, AdminNav, AdminRail } from "@/features/super-admin/components/admin-nav"
import { MfaGate } from "@/features/super-admin/components/mfa-gate"
import { getAdminGate } from "@/features/super-admin/guard"
import { countContactRequests } from "@/features/super-admin/queries"

export const metadata: Metadata = {
  title: { default: "Super Admin", template: "%s · Mooko Admin" },
  robots: { index: false, follow: false },
}

export default function SuperAdminLayout({ children }: LayoutProps<"/super-admin">) {
  return (
    <>
      <ZodJitless />
      <Suspense
        fallback={
          <Shell>
            <PageSkeleton />
          </Shell>
        }
      >
        <Gate>{children}</Gate>
      </Suspense>
    </>
  )
}

/** Restaurant search: plain GET to the list page, so it works anywhere without JS. */
function SearchBox({ dark = false }: { dark?: boolean }) {
  return (
    <form role="search" action="/super-admin/restaurants" className="relative">
      <SearchIcon
        className={`pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 ${dark ? "text-white/50" : "text-muted-foreground"}`}
        aria-hidden
      />
      <input
        type="search"
        name="q"
        maxLength={60}
        placeholder="Find a restaurant"
        aria-label="Quick search: restaurants"
        className={
          dark
            ? "h-11 w-full rounded-xl bg-white/10 pr-3 pl-9 text-base text-white lg:text-sm placeholder:text-white/50 focus-visible:ring-2 focus-visible:ring-brand-lime focus-visible:outline-none"
            : "h-11 w-full rounded-xl bg-white pr-3 pl-9 text-base border lg:text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        }
      />
    </form>
  )
}

const ADMIN_BADGE = "rounded-md bg-brand-lime px-2 py-0.5 text-xs font-bold text-brand-black"
const RAIL_ICON = "pressable grid size-11 place-items-center rounded-xl text-white/75 hover:bg-white/10 hover:text-white"

/**
 * Phones (<768): black top bar + drawer. Tablets (768–1023): icon rail. Desktop (≥1024): full sidebar.
 * Without `nav` (the MFA gate) there is only the top bar with Dashboard and Sign out.
 */
function Shell({ children, nav = false, inboxNew = 0 }: { children: React.ReactNode; nav?: boolean; inboxNew?: number }) {
  // inboxNew: new contact-form messages, shown on the Overview entry (UX audit Step 15).
  const flags = { v2Events: isV2Enabled("EVENTS"), inboxNew }
  const footerLinks = (
    <div className="space-y-1">
      <Button asChild variant="ghost" className="h-11 w-full justify-start text-white/80 hover:bg-white/10 hover:text-white">
        <Link href="/dashboard">
          <LayoutGridIcon aria-hidden /> Restaurant dashboard
        </Link>
      </Button>
      <SignOutButton className="h-11 w-full justify-start text-white/80 hover:bg-white/10 hover:text-white">
        <LogOutIcon aria-hidden /> Sign out
      </SignOutButton>
    </div>
  )

  return (
    <div data-app-shell className="min-h-dvh md:flex">
      {nav ? (
        <aside className="sticky top-0 hidden h-dvh w-[4.5rem] shrink-0 flex-col items-center gap-4 overflow-y-auto bg-brand-black py-4 text-white md:flex lg:hidden">
          <Link href="/super-admin" aria-label="Super Admin overview" className="pressable shrink-0">
            <Image src="/icons/icon-192.png" alt="" width={40} height={40} className="size-10 rounded-xl" />
          </Link>
          <Link href="/super-admin/restaurants" aria-label="Find a restaurant" className={RAIL_ICON}>
            <SearchIcon className="size-5" aria-hidden />
          </Link>
          <div className="flex-1">
            <AdminRail flags={flags} />
          </div>
          <div className="flex flex-col items-center gap-1 border-t border-white/10 pt-3">
            <Link href="/dashboard" aria-label="Restaurant dashboard" className={RAIL_ICON}>
              <LayoutGridIcon className="size-5" aria-hidden />
            </Link>
            <SignOutButton className="size-11 rounded-xl p-0 text-white/75 hover:bg-white/10 hover:text-white">
              <LogOutIcon className="size-5" aria-hidden />
              <span className="sr-only">Sign out</span>
            </SignOutButton>
          </div>
        </aside>
      ) : null}
      {nav ? (
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-brand-black text-white lg:flex">
          <div className="space-y-4 p-4">
            <Link href="/super-admin" className="relative hit-target flex items-center gap-2 px-1">
              <Logo onDark still />
              <span className={ADMIN_BADGE}>ADMIN</span>
            </Link>
            <SearchBox dark />
          </div>
          <div className="flex-1 overflow-y-auto px-3 pb-4">
            <AdminNav flags={flags} />
          </div>
          <div className="border-t border-white/10 p-3">{footerLinks}</div>
        </aside>
      ) : null}

      <div className="min-w-0 flex-1">
        <header className={`safe-pt sticky top-0 z-30 bg-brand-black text-white ${nav ? "md:hidden" : ""}`}>
          <div className="safe-px mx-auto flex h-14 max-w-7xl items-center justify-between gap-2">
            <Link href="/super-admin" className="relative hit-target flex items-center gap-3">
              <Logo onDark still />
              <span className={ADMIN_BADGE}>ADMIN</span>
            </Link>
            {nav ? (
              <div className="flex items-center">
                <Link
                  href="/super-admin/restaurants"
                  aria-label="Find a restaurant"
                  className="pressable grid size-11 place-items-center rounded-xl text-white hover:bg-white/10"
                >
                  <SearchIcon className="size-5" aria-hidden />
                </Link>
                <AdminDrawer flags={flags} header={<SearchBox dark />} footer={footerLinks} />
              </div>
            ) : (
              <div className="flex items-center gap-1">
                <Button asChild variant="ghost" size="sm" className="text-white hover:bg-white/10 hover:text-white">
                  <Link href="/dashboard">Dashboard</Link>
                </Button>
                <SignOutButton size="sm" className="text-white hover:bg-white/10 hover:text-white">
                  <LogOutIcon aria-hidden />
                  <span className="sr-only sm:not-sr-only">Sign out</span>
                </SignOutButton>
              </div>
            )}
          </div>
        </header>
        <main className="safe-px safe-pb mx-auto max-w-7xl py-6 md:px-6 md:py-8 lg:px-8 lg:py-10">{children}</main>
      </div>
    </div>
  )
}

async function Gate({ children }: { children: React.ReactNode }) {
  const gate = await getAdminGate()
  // Navigation and search only after MFA (AAL2); the gate itself has no admin chrome.
  if (gate.kind === "needs-mfa") {
    return (
      <Shell>
        <MfaGate />
      </Shell>
    )
  }
  const inbox = await countContactRequests()
  return (
    <TooltipProvider>
      <Shell nav inboxNew={inbox.new}>
        {children}
      </Shell>
    </TooltipProvider>
  )
}
