import type { Metadata } from "next"
import { Suspense } from "react"
import { DashboardChrome, DashboardChromeSkeleton } from "@/components/dashboard/dashboard-chrome"
import { TooltipProvider } from "@/components/ui/tooltip"

export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s · Mooko Dashboard" },
  robots: { index: false, follow: false },
}

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <TooltipProvider delayDuration={200}>
      <div className="min-h-dvh lg:flex">
        <Suspense fallback={<DashboardChromeSkeleton />}>
          <DashboardChrome />
        </Suspense>
        <div className="min-w-0 flex-1">
          <main className="safe-px safe-pb mx-auto w-full max-w-5xl py-6 lg:px-8 lg:py-10">{children}</main>
        </div>
      </div>
    </TooltipProvider>
  )
}
