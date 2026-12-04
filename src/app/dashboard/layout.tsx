import type { Metadata } from "next"
import { Suspense } from "react"
import {
  DashboardChrome,
  DashboardChromeSkeleton,
  DashboardTopBar,
  DashboardTopBarSkeleton,
} from "@/components/dashboard/dashboard-chrome"
import { TooltipProvider } from "@/components/ui/tooltip"
import { ZodJitless } from "@/components/zod-jitless"

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s · Mooko Dashboard" },
  robots: { index: false, follow: false },
}

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <TooltipProvider delayDuration={200}>
      {/* Only dashboard/admin forms validate with Zod in the browser; public pages stay Zod-free. */}
      <ZodJitless />
      <div className="min-h-dvh md:flex">
        <Suspense fallback={<DashboardChromeSkeleton />}>
          <DashboardChrome />
        </Suspense>
        <div className="min-w-0 flex-1">
          <Suspense fallback={<DashboardTopBarSkeleton />}>
            <DashboardTopBar />
          </Suspense>
          {/* Max 1280px. Bottom padding reserves the tab bar (56px + notch) plus 32px, so nothing hides behind it. */}
          <main className="safe-px mx-auto w-full max-w-7xl pt-6 pb-[calc(3.5rem+env(safe-area-inset-bottom)+2rem)] md:pt-8 md:pb-12 print:max-w-none print:p-0">
            {children}
          </main>
        </div>
      </div>
    </TooltipProvider>
  )
}
