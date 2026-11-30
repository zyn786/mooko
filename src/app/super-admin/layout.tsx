import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { LogOutIcon } from "lucide-react"
import { PageSkeleton } from "@/components/dashboard/page-states"
import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { signOut } from "@/features/auth/actions"
import { TooltipProvider } from "@/components/ui/tooltip"
import { AdminNav } from "@/features/super-admin/components/admin-nav"
import { MfaGate } from "@/features/super-admin/components/mfa-gate"
import { getAdminGate } from "@/features/super-admin/guard"

export const metadata: Metadata = {
  title: { default: "Super Admin", template: "%s · Mooko Admin" },
  robots: { index: false, follow: false },
}

export default function SuperAdminLayout({ children }: LayoutProps<"/super-admin">) {
  return (
    <div className="min-h-dvh">
      <header className="safe-pt border-b bg-brand-black text-white">
        <div className="safe-px mx-auto flex h-14 max-w-6xl items-center justify-between gap-3">
          <Link href="/super-admin" className="flex items-center gap-3">
            <Logo inverted />
            <span className="rounded-md bg-brand-lime px-2 py-0.5 text-xs font-bold text-brand-black">ADMIN</span>
          </Link>
          <div className="flex items-center gap-1">
            <Button asChild variant="ghost" size="sm" className="text-white hover:bg-white/10 hover:text-white">
              <Link href="/dashboard">Dashboard</Link>
            </Button>
            <form action={signOut}>
              <Button
                type="submit"
                variant="ghost"
                size="sm"
                className="text-white hover:bg-white/10 hover:text-white"
              >
                <LogOutIcon aria-hidden />
                <span className="sr-only sm:not-sr-only">Sign out</span>
              </Button>
            </form>
          </div>
        </div>
      </header>
      <main className="safe-px safe-pb mx-auto max-w-6xl py-6 lg:py-10">
        <Suspense fallback={<PageSkeleton />}>
          <Gate>{children}</Gate>
        </Suspense>
      </main>
    </div>
  )
}

async function Gate({ children }: { children: React.ReactNode }) {
  const gate = await getAdminGate()
  if (gate.kind === "needs-mfa") return <MfaGate />
  return (
    <TooltipProvider>
      <AdminNav />
      {children}
    </TooltipProvider>
  )
}
