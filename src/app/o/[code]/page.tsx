import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"
import { preconnect } from "react-dom"
import { Logo } from "@/components/brand/logo"
import { Skeleton } from "@/components/ui/skeleton"
import { Tracker } from "@/features/engagement/components/tracker"
import { getPublicMenu } from "@/features/menu/queries"
import { TableOrder } from "@/features/orders/components/table-order"
import { requirePublicRestaurant } from "@/features/public-page/queries"
import { isOrdersEnabled, lookupTable } from "@/lib/engines/order"

export const metadata: Metadata = { title: "Order", robots: { index: false, follow: false } }

/**
 * V2 table orders (M8): the QR/NFC tag on a table opens this page. The menu with an order cart;
 * no payment (pay at the counter). Never cached (service worker: /o/ is private).
 */
export default function TableOrderPage({ params }: PageProps<"/o/[code]">) {
  if (!isOrdersEnabled()) notFound()
  preconnect("https://res.cloudinary.com")
  return (
    <main className="relative min-h-dvh overflow-x-clip bg-background sm:py-6">
      <Suspense fallback={<OrderSkeleton />}>
        <TableMenu params={params} />
      </Suspense>
    </main>
  )
}

async function TableMenu({ params }: Pick<PageProps<"/o/[code]">, "params">) {
  await connection()
  const { code } = await params
  const table = await lookupTable(code)
  if (!table) {
    return (
      <div className="safe-px mx-auto max-w-md space-y-3 py-16 text-center">
        <Logo className="mx-auto text-[22px]" />
        <h1 className="font-heading text-xl font-bold tracking-tight">This table tag isn&apos;t active</h1>
        <p className="text-sm text-muted-foreground">Please order at the counter or ask the staff.</p>
      </div>
    )
  }
  const r = await requirePublicRestaurant(table.slug)
  const menu = await getPublicMenu(r.id)
  return (
    <article className="push-in mx-auto min-h-dvh max-w-xl bg-background sm:min-h-0 sm:overflow-clip sm:rounded-3xl sm:border lg:max-w-6xl">
      <Tracker restaurantId={r.id} view="menu_view" />
      <TableOrder
        tag={code.toLowerCase()}
        tableLabel={table.label}
        restaurantName={r.name}
        restaurantSlug={r.slug}
        currency={table.currency}
        categories={menu.categories}
      />
      {/* Room for the floating help button and, below lg, the "View order" bar. */}
      <footer className="border-t pt-6 pb-[calc(10rem+env(safe-area-inset-bottom))] lg:pb-22 text-center text-xs text-muted-foreground">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 hover:text-foreground">
          Powered by <Logo className="text-sm" />
        </Link>
      </footer>
    </article>
  )
}

function OrderSkeleton() {
  return (
    <div
      className="mx-auto max-w-xl space-y-4 px-4 py-4 sm:rounded-3xl sm:border lg:max-w-6xl"
      aria-busy="true"
      aria-label="Loading menu"
    >
      <Skeleton className="h-11 w-full rounded-xl" />
      <Skeleton className="h-6 w-32" />
      {Array.from({ length: 4 }).map((_, i) => (
        <Skeleton key={i} className="h-24 w-full rounded-2xl" />
      ))}
    </div>
  )
}
