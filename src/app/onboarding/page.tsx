import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { ClockIcon } from "lucide-react"
import { AuthShell } from "@/components/auth/auth-shell"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { requireUser } from "@/features/auth/session"
import { RestaurantSignupForm } from "@/features/onboarding/components/restaurant-form"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Set up your restaurant", robots: { index: false } }

export default function OnboardingPage() {
  return (
    <AuthShell
      title="Set up your restaurant"
      description="Step 2 of 2 · The basics for your Mooko page. Your 30-day free trial starts right away; add your menu, Wi-Fi, photos and hours next."
    >
      <Suspense fallback={<FormSkeleton />}>
        <Onboarding />
      </Suspense>
    </AuthShell>
  )
}

async function Onboarding() {
  const user = await requireUser("/onboarding")
  const supabase = await createClient()
  const [{ data: pending }, { data: categories }] = await Promise.all([
    supabase.from("restaurants").select("id, name").eq("created_by", user.id).eq("status", "pending").limit(1).maybeSingle(),
    supabase.from("business_categories").select("id, name").eq("is_active", true).order("sort_order"),
  ])

  if (pending) {
    return (
      <div className="space-y-4 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-brand-lime">
          <ClockIcon className="size-6 text-brand-black" aria-hidden />
        </span>
        <p className="font-heading text-h3 font-semibold">{pending.name} is waiting for approval</p>
        <p className="text-sm text-muted-foreground">
          You can already set up your menu and profile in the dashboard. Your page goes live once Mooko approves it.
        </p>
        <Button asChild className="min-h-12 w-full">
          <Link href="/dashboard">Go to your dashboard</Link>
        </Button>
      </div>
    )
  }

  return <RestaurantSignupForm categories={categories ?? []} />
}

function FormSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-full" />
    </div>
  )
}
