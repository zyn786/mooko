import Link from "next/link"
import { Suspense } from "react"
import { PlusIcon, StoreIcon } from "lucide-react"
import { EmptyState, PageHeader, PageSkeleton } from "@/components/dashboard/page-states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { StatusActions } from "@/features/super-admin/components/status-actions"
import { getAdminGate } from "@/features/super-admin/guard"
import { listRestaurantsForAdmin } from "@/features/super-admin/queries"

const STATUS_BADGE = {
  pending: "outline",
  active: "default",
  suspended: "destructive",
  archived: "secondary",
} as const

export default function SuperAdminHome() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Restaurants />
    </Suspense>
  )
}

async function Restaurants() {
  const gate = await getAdminGate()
  if (gate.kind !== "ok") return null
  const restaurants = await listRestaurantsForAdmin()

  return (
    <>
      <PageHeader
        title="Restaurants"
        description={`${restaurants.length} on the platform`}
        actions={
          <Button asChild className="h-11">
            <Link href="/super-admin/restaurants/create">
              <PlusIcon aria-hidden />
              New restaurant
            </Link>
          </Button>
        }
      />
      {restaurants.length === 0 ? (
        <EmptyState
          icon={<StoreIcon className="size-5" aria-hidden />}
          title="No restaurants yet"
          body="Create the first restaurant and invite its owner."
        />
      ) : (
        <ul className="space-y-3">
          {restaurants.map((r) => (
            <li key={r.id}>
              <Card>
                <CardContent className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-heading font-semibold">{r.name}</p>
                      <Badge variant={STATUS_BADGE[r.status]} className="capitalize">
                        {r.status}
                      </Badge>
                      {r.isPublished ? <Badge variant="secondary">Published</Badge> : null}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      /b/{r.slug}
                      {r.category ? ` · ${r.category}` : ""}
                    </p>
                    <p className="text-sm break-all text-muted-foreground">
                      Owner:{" "}
                      {r.owners.length
                        ? r.owners.map((o) => `${o.email ?? "unknown"}${o.status === "invited" ? " (invited)" : ""}`).join(", ")
                        : "none"}
                    </p>
                  </div>
                  <StatusActions restaurantId={r.id} name={r.name} status={r.status} />
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
