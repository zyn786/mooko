import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { TableIcon } from "lucide-react"
import { cn } from "cn"
import { EmptyState, ForbiddenState, NoRestaurantState, PageHeader } from "@/components/dashboard/page-states"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { SEGMENTED_TRACK, segmentClass } from "@/components/ui/segmented"
import { OrderBoard } from "@/features/orders/components/order-board"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { getLiveOrders, isOrdersEnabled, listTables, newOrderCounts } from "@/lib/engines/order"

export const metadata: Metadata = { title: "Orders" }

/** V2 table orders (M8): the live board for owners and managers, one branch at a time. */
export default function OrdersPage({ searchParams }: PageProps<"/dashboard/orders">) {
  if (!isOrdersEnabled()) notFound()
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <OrdersContent searchParams={searchParams} />
    </Suspense>
  )
}

async function OrdersContent({ searchParams }: Pick<PageProps<"/dashboard/orders">, "searchParams">) {
  const access = await getRestaurantAccess()
  if (access.kind === "no-restaurant") return <NoRestaurantState isAdmin={access.ctx.isAdmin} />
  if (access.kind === "forbidden") return <ForbiddenState />

  const { id } = access.active.restaurant
  const overview = await listTables(id)
  if (!overview) return <ForbiddenState />
  const { branch } = await searchParams
  const branchId = overview.branches.find((b) => b.id === branch)?.id ?? overview.branches[0]?.id ?? null

  // Tables live on QR & NFC (UX audit Step 14). One way there: "Add tables" while this branch has
  // none switched on, otherwise "Table tags" in the board's toolbar.
  const tablesButton = (
    <Button asChild variant="outline" className="h-11 bg-white">
      <Link href="/dashboard/qr#tables">
        <TableIcon aria-hidden /> Table tags
      </Link>
    </Button>
  )
  const description = "Live table orders. New orders show up within a few seconds."
  if (!branchId) return <PageHeader title="Orders" description={description} actions={tablesButton} />

  const noCounts: Record<string, number> = {}
  const [board, waiting] = await Promise.all([
    getLiveOrders(id, branchId),
    // A hint only: if it can't be read, the board still opens.
    overview.branches.length > 1 ? newOrderCounts(id).catch(() => noCounts) : noCounts,
  ])
  const hasTables = overview.tables.some((t) => t.branchId === branchId && t.active)
  const live = board.ok && board.data
  const header = <PageHeader title="Orders" description={description} actions={live || !hasTables ? undefined : tablesButton} />

  return (
    <>
      {header}
      {overview.branches.length > 1 ? (
        <nav aria-label="Branch" className={cn(SEGMENTED_TRACK, "mb-6 flex-wrap")}>
          {overview.branches.map((b) => (
            <Link
              key={b.id}
              href={`/dashboard/orders?branch=${b.id}`}
              aria-current={b.id === branchId ? "page" : undefined}
              className={segmentClass(b.id === branchId, "flex-auto basis-auto")}
            >
              <span className="truncate">{b.name}</span>
              {waiting[b.id] ? (
                <span className="tabular-nums text-muted-foreground">
                  {waiting[b.id]}
                  <span className="sr-only"> new</span>
                </span>
              ) : null}
            </Link>
          ))}
        </nav>
      ) : null}
      {!hasTables ? (
        <div className="mb-6">
          <EmptyState
            icon={<TableIcon className="size-5" aria-hidden />}
            title="No table tags yet"
            body="Add your tables and put their QR codes on them. Guests scan, order from the menu, and pay at the counter."
            action={
              <Button asChild className="h-11">
                <Link href="/dashboard/qr#tables">Add tables</Link>
              </Button>
            }
          />
        </div>
      ) : null}
      {board.ok && board.data ? (
        <OrderBoard key={branchId} restaurantId={id} branchId={branchId} initial={board.data} actions={hasTables ? tablesButton : undefined} />
      ) : (
        <p role="alert" className="rounded-2xl border bg-white p-4 text-sm">
          {board.ok ? "Orders aren't available right now." : board.error}
        </p>
      )}
    </>
  )
}
