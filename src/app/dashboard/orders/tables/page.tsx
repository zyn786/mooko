import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { ArrowLeftIcon } from "lucide-react"
import { ForbiddenState, NoRestaurantState, PAGE_TITLE } from "@/components/dashboard/page-states"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { BranchTables } from "@/features/orders/components/tables-manager"
import { tableOrderUrl } from "@/features/orders/table-url"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { isOrdersEnabled, listTables } from "@/lib/engines/order"

export const metadata: Metadata = { title: "Tables" }

/** V2 table orders (M8): each table gets its own tag (QR code or NFC sticker) for ordering. */
export default function TablesPage() {
  if (!isOrdersEnabled()) notFound()
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <TablesContent />
    </Suspense>
  )
}

async function TablesContent() {
  const access = await getRestaurantAccess()
  if (access.kind === "no-restaurant") return <NoRestaurantState isAdmin={access.ctx.isAdmin} />
  if (access.kind === "forbidden") return <ForbiddenState />

  const { id } = access.active.restaurant
  const overview = await listTables(id)
  if (!overview) return <ForbiddenState />
  const full = overview.limit !== null && overview.used >= overview.limit

  return (
    <>
      <div className="mb-6">
        <Button asChild variant="ghost" className="-ml-3 h-11">
          <Link href="/dashboard/orders">
            <ArrowLeftIcon aria-hidden /> Orders
          </Link>
        </Button>
        <h1 className={PAGE_TITLE}>Tables</h1>
        <p className="text-muted-foreground">
          Each table has its own tag. Guests scan it to order; the order shows the table&apos;s name.{" "}
          {overview.limit === null
            ? `${overview.used} in use.`
            : `${overview.used} of ${overview.limit} in use on your plan (switched-off tables don't count).`}
        </p>
      </div>
      {full ? (
        <p role="status" className="mb-6 rounded-2xl bg-brand-lime p-4 text-sm font-medium text-brand-black">
          You&apos;ve reached your plan&apos;s table limit. Switch a table off, or{" "}
          <Link href="/dashboard/settings/billing" className="underline underline-offset-4">
            change your plan
          </Link>
          .
        </p>
      ) : null}
      <div className="grid gap-6 lg:grid-cols-2">
        {overview.branches.map((b) => (
          <BranchTables
            key={b.id}
            restaurantId={id}
            branchId={b.id}
            branchName={b.name}
            full={full}
            tables={overview.tables.filter((t) => t.branchId === b.id).map((t) => ({ ...t, url: tableOrderUrl(t.tagCode) }))}
          />
        ))}
      </div>
    </>
  )
}
