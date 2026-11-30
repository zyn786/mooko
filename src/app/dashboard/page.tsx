import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { LogOutIcon, StoreIcon } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { signOut } from "@/features/auth/actions"
import { requireUser } from "@/features/auth/session"
import { getMyRestaurants, isPlatformAdmin } from "@/features/restaurants/queries"

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } }

const statusLabel = {
  pending: "Pending approval",
  active: "Active",
  suspended: "Suspended",
  archived: "Archived",
} as const

// Phase 1 landing: real membership data. Full dashboard shell arrives in Phase 2.
export default function DashboardPage() {
  return (
    <div className="min-h-dvh">
      <header className="safe-px safe-pt border-b bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between">
          <Logo />
          <form action={signOut}>
            <Button type="submit" variant="ghost" size="sm">
              <LogOutIcon aria-hidden />
              Sign out
            </Button>
          </form>
        </div>
      </header>
      <main className="safe-px mx-auto max-w-5xl py-8">
        <Suspense fallback={<DashboardSkeleton />}>
          <DashboardContent />
        </Suspense>
      </main>
    </div>
  )
}

async function DashboardContent() {
  const user = await requireUser("/dashboard")
  const [restaurants, admin] = await Promise.all([getMyRestaurants(user.id), isPlatformAdmin(user.id)])

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Welcome back</h1>
        <p className="mt-1 break-all text-muted-foreground">Signed in as {user.email}</p>
      </div>

      {admin ? (
        <Card className="border-brand-black">
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-heading font-semibold">Mooko platform admin</p>
              <p className="text-sm text-muted-foreground">
                {user.aal === "aal2"
                  ? "Two-factor verified."
                  : "Two-factor authentication is required before admin tools unlock."}
              </p>
            </div>
            <Badge variant={user.aal === "aal2" ? "default" : "outline"}>
              {user.aal === "aal2" ? "MFA verified" : "MFA required"}
            </Badge>
          </CardContent>
        </Card>
      ) : null}

      <section aria-labelledby="restaurants-heading" className="space-y-3">
        <h2 id="restaurants-heading" className="text-lg font-semibold">
          Your restaurants
        </h2>
        {restaurants.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
              <span className="grid size-12 place-items-center rounded-full bg-muted">
                <StoreIcon className="size-5" aria-hidden />
              </span>
              <p className="font-heading font-semibold">No restaurant linked yet</p>
              <p className="max-w-sm text-sm text-muted-foreground">
                When the Mooko team adds your restaurant, it will appear here.
              </p>
              <Button asChild variant="outline">
                <Link href="/contact">Contact Mooko</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {restaurants.map(({ memberId, role, restaurant }) => (
              <li key={memberId}>
                <Card>
                  <CardContent className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <p className="min-w-0 truncate font-heading font-semibold">{restaurant.name}</p>
                      <Badge variant="secondary" className="capitalize">
                        {role}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {statusLabel[restaurant.status]} ·{" "}
                      {restaurant.isPublished ? "Published" : "Not published"}
                    </p>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading">
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-5 w-64" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
      </div>
    </div>
  )
}
