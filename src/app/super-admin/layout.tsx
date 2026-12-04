import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { LayoutGridIcon, LogOutIcon, SearchIcon } from "lucide-react"
import { PageSkeleton } from "@/components/dashboard/page-states"
import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { SignOutButton } from "@/components/pwa/sign-out-button"
import { TooltipProvider } from "@/components/ui/tooltip"
import { ZodJitless } from "@/components/zod-jitless"
import { AdminNav } from "@/features/super-admin/components/admin-nav"
import { MfaGate } from "@/features/super-admin/components/mfa-gate"
import { getAdminGate } from "@/features/super-admin/guard"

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
            ? "h-11 w-full rounded-xl bg-white/10 pr-3 pl-8 text-base text-white placeholder:text-white/50 focus-visible:ring-2 focus-visible:ring-brand-lime focus-visible:outline-none"
            : "h-11 w-full rounded-xl bg-white pr-3 pl-8 text-base ring-1 ring-black/[0.06] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        }
      />
    </form>
  )
}

function Shell({ children, nav = false }: { children: React.ReactNode; nav?: boolean }) {
  return (
    <div className="min-h-dvh lg:flex">
      {nav ? (
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-brand-black text-white lg:flex">
          <div className="space-y-4 p-4">
            <Link href="/super-admin" className="relative hit-target flex items-center gap-2 px-1">
              <Logo inverted />
              <span className="rounded-md bg-brand-lime px-2 py-0.5 text-xs font-bold text-brand-black">ADMIN</span>
            </Link>
            <SearchBox dark />
          </div>
          <div className="flex-1 overflow-y-auto px-3 pb-4">
            <AdminNav variant="sidebar" />
          </div>
          <div className="space-y-1 border-t border-white/10 p-3">
            <Button
              asChild
              variant="ghost"
              className="min-h-11 w-full justify-start text-white/80 hover:bg-white/10 hover:text-white"
            >
              <Link href="/dashboard">
                <LayoutGridIcon aria-hidden /> Restaurant dashboard
              </Link>
            </Button>
            <SignOutButton className="min-h-11 w-full justify-start text-white/80 hover:bg-white/10 hover:text-white">
              <LogOutIcon aria-hidden /> Sign out
            </SignOutButton>
          </div>
        </aside>
      ) : null}

      <div className="min-w-0 flex-1">
        <header className={`safe-pt border-b bg-brand-black text-white ${nav ? "lg:hidden" : ""}`}>
          <div className="safe-px mx-auto flex min-h-14 max-w-7xl flex-wrap items-center justify-between gap-x-3 gap-y-1 py-1">
            <Link href="/super-admin" className="relative hit-target flex items-center gap-3">
              <Logo inverted />
              <span className="rounded-md bg-brand-lime px-2 py-0.5 text-xs font-bold text-brand-black">ADMIN</span>
            </Link>
            <div className="flex items-center gap-1">
              <Button asChild variant="ghost" size="sm" className="text-white hover:bg-white/10 hover:text-white">
                <Link href="/dashboard">Dashboard</Link>
              </Button>
              <SignOutButton size="sm" className="text-white hover:bg-white/10 hover:text-white">
                <LogOutIcon aria-hidden />
                <span className="sr-only sm:not-sr-only">Sign out</span>
              </SignOutButton>
            </div>
          </div>
        </header>
        <main className="safe-px safe-pb mx-auto max-w-7xl py-6 md:py-8 lg:py-12">
          {nav ? (
            <div className="lg:hidden">
              <AdminNav />
              <div className="mb-6">
                <SearchBox />
              </div>
            </div>
          ) : null}
          {children}
        </main>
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
  return (
    <TooltipProvider>
      <Shell nav>{children}</Shell>
    </TooltipProvider>
  )
}
