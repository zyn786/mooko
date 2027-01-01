import type { Metadata } from "next"
import { Suspense } from "react"
import { DashboardChrome, DashboardChromeSkeleton } from "@/components/dashboard/dashboard-chrome"
import { DashboardTopBar, DashboardTopBarSkeleton } from "@/components/dashboard/top-bar"
import { TooltipProvider } from "@/components/ui/tooltip"
import { ZodJitless } from "@/components/zod-jitless"

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s · Mooko" },
  robots: { index: false, follow: false },
}

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <TooltipProvider delayDuration={200}>
      {/* Only dashboard/admin forms validate with Zod in the browser; public pages stay Zod-free. */}
      <ZodJitless />
      <div data-app-shell className="min-h-dvh lg:flex">
        <Suspense fallback={<DashboardChromeSkeleton />}>
          <DashboardChrome />
        </Suspense>
        <div className="min-w-0 flex-1">
          <Suspense fallback={<DashboardTopBarSkeleton />}>
            <DashboardTopBar />
          </Suspense>
          {/* Bottom padding clears the mobile tab bar. */}
          <main className="safe-px mx-auto w-full max-w-[84rem] pt-6 pb-28 lg:px-8 lg:pt-8 lg:pb-10 print:max-w-none print:p-0">
            {children}
          </main>
        </div>
      </div>
    </TooltipProvider>
  )
}
