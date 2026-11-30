import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon, SearchIcon, StoreIcon } from "lucide-react"
import { cn } from "cn"
import { EmptyState, PageHeader, PageSkeleton } from "@/components/dashboard/page-states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { StatusActions } from "@/features/super-admin/components/status-actions"
import { getAdminGate } from "@/features/super-admin/guard"
import { ADMIN_PAGE_SIZE, listRestaurantsForAdmin } from "@/features/super-admin/queries"
import { adminListFilterSchema } from "@/features/super-admin/schemas"

export const metadata: Metadata = { title: "Restaurants" }

const STATUS_BADGE = { pending: "outline", active: "default", suspended: "destructive", archived: "secondary" } as const

export default function RestaurantsAdminPage({ searchParams }: PageProps<"/super-admin/restaurants">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <List searchParams={searchParams} />
    </Suspense>
  )
}

async function List({ searchParams }: Pick<PageProps<"/super-admin/restaurants">, "searchParams">) {
  const gate = await getAdminGate()
  if (gate.kind !== "ok") return null
  const filter = adminListFilterSchema.parse(await searchParams)
  const { rows, total } = await listRestaurantsForAdmin(filter)
  const pages = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE))
  const href = (patch: Partial<typeof filter>) => {
    const next = { ...filter, page: 1, ...patch }
    const p = new URLSearchParams()
    if (next.q) p.set("q", next.q)
    if (next.status !== "all") p.set("status", next.status)
    if (next.page > 1) p.set("page", String(next.page))
    return `/super-admin/restaurants${p.size ? `?${p}` : ""}`
  }

  return (
    <>
      <PageHeader
        title="Restaurants"
        description={`${total} ${total === 1 ? "restaurant" : "restaurants"}`}
        actions={
          <Button asChild className="h-11">
            <Link href="/super-admin/restaurants/create">
              <PlusIcon aria-hidden /> New restaurant
            </Link>
          </Button>
        }
      />

      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <form method="get" role="search" className="flex gap-2">
          {filter.status !== "all" ? <input type="hidden" name="status" value={filter.status} /> : null}
          <Input
            type="search"
            name="q"
            defaultValue={filter.q}
            placeholder="Search name or web address"
            aria-label="Search restaurants"
            className="h-11 w-full bg-white sm:w-72"
          />
          <Button type="submit" variant="outline" className="h-11 bg-white" aria-label="Search">
            <SearchIcon aria-hidden />
          </Button>
        </form>
        <nav aria-label="Filter by status" className="-mx-1 flex gap-2 overflow-x-auto px-1">
          {(["all", "pending", "active", "suspended", "archived"] as const).map((s) => (
            <Link
              key={s}
              href={href({ status: s })}
              aria-current={filter.status === s ? "true" : undefined}
              className={cn(
                "inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-medium capitalize whitespace-nowrap",
                filter.status === s ? "border-brand-black bg-brand-black text-white" : "bg-white hover:bg-muted",
              )}
            >
              {s}
            </Link>
          ))}
        </nav>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={<StoreIcon className="size-5" aria-hidden />} title="No restaurants found" body="Try another search or filter." />
      ) : (
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r.id}>
              <Card>
                <CardContent className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/super-admin/restaurants/${r.id}`} className="truncate font-heading font-semibold underline-offset-4 hover:underline">
                        {r.name}
                      </Link>
                      <Badge variant={STATUS_BADGE[r.status]} className="capitalize">{r.status}</Badge>
                      {r.isPublished ? <Badge variant="secondary">Published</Badge> : null}
                      {r.plan ? <Badge variant="outline">{r.plan}</Badge> : null}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      /b/{r.slug}
                      {r.category ? ` · ${r.category}` : ""}
                      {r.city ? ` · ${r.city}` : ""}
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

      {pages > 1 ? (
        <nav aria-label="Pagination" className="mt-6 flex items-center justify-between gap-2">
          {filter.page > 1 ? (
            <Button asChild variant="outline" className="h-11 bg-white">
              <Link href={href({ page: filter.page - 1 })}><ChevronLeftIcon aria-hidden /> Previous</Link>
            </Button>
          ) : <span />}
          <span className="text-sm text-muted-foreground">Page {filter.page} of {pages}</span>
          {filter.page < pages ? (
            <Button asChild variant="outline" className="h-11 bg-white">
              <Link href={href({ page: filter.page + 1 })}>Next <ChevronRightIcon aria-hidden /></Link>
            </Button>
          ) : <span />}
        </nav>
      ) : null}
    </>
  )
}
