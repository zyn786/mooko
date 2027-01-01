import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { Suspense } from "react"
import { ClockIcon } from "lucide-react"
import { AuthShell } from "@/components/auth/auth-shell"
import { ZodJitless } from "@/components/zod-jitless"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { appUrl } from "@/config/env"
import { accessPointUrl } from "@/features/access-points/queries"
import { requireUser } from "@/features/auth/session"
import { getMenuForDashboard } from "@/features/menu/queries"
import { SetupWizard, type SetupData } from "@/features/onboarding/components/setup-wizard"
import { tableNumber } from "@/features/onboarding/setup"
import { getPageExtras } from "@/features/public-page/dashboard-queries"
import { hasAnyHours, parseOpeningHours } from "@/features/public-page/hours"
import { getDashboardContext } from "@/features/restaurants/context"
import { getRestaurant } from "@/features/restaurants/queries"
import { getPlanUsage } from "@/features/subscriptions/queries"
import { isMenuImportConfigured } from "@/lib/menu-import"
import { getEntitlement } from "@/lib/subscriptions/entitlement"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Set up your café", robots: { index: false } }

export default function OnboardingPage({ searchParams }: PageProps<"/onboarding">) {
  return (
    <>
      <ZodJitless />
      <Suspense fallback={<SetupSkeleton />}>
        <Onboarding searchParams={searchParams} />
      </Suspense>
    </>
  )
}

async function Onboarding({ searchParams }: Pick<PageProps<"/onboarding">, "searchParams">) {
  await requireUser("/onboarding")
  const { active } = await getDashboardContext()
  const { step } = await searchParams
  // Staff can't set up the café they work at; without a step they can still register their own.
  if (active?.role === "staff" && step && step !== "place") redirect("/dashboard")
  if (!active || active.role === "staff") return <SetupWizard data={null} />
  if (active.restaurant.status === "pending") return <WaitingForApproval name={active.restaurant.name} />
  return <SetupWizard data={await loadSetup(active.restaurant.id)} />
}

async function loadSetup(id: string): Promise<SetupData | null> {
  const supabase = await createClient()
  const [restaurant, menu, extras, usage, entitlement, points] = await Promise.all([
    getRestaurant(id),
    getMenuForDashboard(id),
    getPageExtras(id),
    getPlanUsage(id),
    getEntitlement(id),
    supabase
      .from("access_points")
      .select("id, code, label, scan_count")
      .eq("restaurant_id", id)
      .eq("kind", "qr")
      .eq("is_active", true)
      .order("created_at"),
  ])
  if (!restaurant) return null
  if (points.error) throw new Error(`Failed to load QR codes: ${points.error.message}`)
  const codes = points.data
  const url = (code: string) => accessPointUrl(restaurant.slug, code)
  const hours = parseOpeningHours(restaurant.opening_hours)
  const test = codes.find((c) => tableNumber(c.label) === 1) ?? codes[0]

  return {
    place: {
      id,
      name: restaurant.name,
      slug: restaurant.slug,
      city: restaurant.city,
      logoUrl: restaurant.logo_url,
      pageUrl: `${appUrl}/b/${restaurant.slug}`,
      live: restaurant.status === "active" && restaurant.is_published && entitlement === "active",
    },
    currency: restaurant.currency,
    menu: menu.categories.map((c) => ({ name: c.name, items: c.items.map((i) => i.name) })),
    canScan: isMenuImportConfigured(),
    wifi: extras.wifi,
    hours,
    testCode: test ? { id: test.id, url: url(test.code), scans: test.scan_count } : null,
    tables: codes.flatMap((c) => {
      const number = tableNumber(c.label)
      return number ? [{ number, url: url(c.code) }] : []
    }),
    codes: usage?.access_points ?? { used: codes.length, limit: null },
    done: {
      welcome: true,
      place: true,
      menu: menu.categories.some((c) => c.items.length > 0),
      wifi: Boolean(extras.wifi) || hasAnyHours(hours),
      scan: codes.some((c) => c.scan_count > 0),
      print: codes.length > 1,
    },
  }
}

function WaitingForApproval({ name }: { name: string }) {
  return (
    <AuthShell title="Almost there">
      <div className="space-y-4 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-brand-lime">
          <ClockIcon className="size-6 text-brand-black" aria-hidden />
        </span>
        <p className="font-heading text-lg font-semibold">{name} is waiting for approval</p>
        <p className="text-sm text-muted-foreground">
          You can already set up your menu and profile in the dashboard. Your page goes live once Mooko approves it.
        </p>
        <Button asChild className="h-12 w-full">
          <Link href="/dashboard">Go to your dashboard</Link>
        </Button>
      </div>
    </AuthShell>
  )
}

function SetupSkeleton() {
  return (
    <div className="safe-pt mx-auto w-full max-w-[26.875rem] space-y-4 px-5" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-12 w-28" />
      <Skeleton className="h-80 w-full rounded-3xl" />
      <Skeleton className="h-20 w-full" />
    </div>
  )
}
