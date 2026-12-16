import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { ArrowLeftIcon } from "lucide-react"
import { ForbiddenState, NoRestaurantState, PAGE_TITLE } from "@/components/dashboard/page-states"
import { PrintButton } from "@/components/dashboard/print-button"
import { QrPrintSkeleton } from "@/components/dashboard/page-skeletons"
import { Button } from "@/components/ui/button"
import { tableOrderUrl } from "@/features/orders/table-url"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { isOrdersEnabled, listTables } from "@/lib/engines/order"
import { qrSvgDataUrl } from "@/lib/qr"

export const metadata: Metadata = { title: "Print table tags" }

/** V2 table orders (M8): one card per active table of a branch, two per A4 row. */
export default function PrintTablesPage({ searchParams }: PageProps<"/dashboard/orders/tables/print">) {
  if (!isOrdersEnabled()) notFound()
  return (
    <Suspense fallback={<QrPrintSkeleton />}>
      <PrintSheet searchParams={searchParams} />
    </Suspense>
  )
}

async function PrintSheet({ searchParams }: Pick<PageProps<"/dashboard/orders/tables/print">, "searchParams">) {
  const access = await getRestaurantAccess()
  if (access.kind === "no-restaurant") return <NoRestaurantState isAdmin={access.ctx.isAdmin} />
  if (access.kind === "forbidden") return <ForbiddenState />

  const { restaurant } = access.active
  const overview = await listTables(restaurant.id)
  if (!overview) return <ForbiddenState />
  const { branch } = await searchParams
  const branchInfo = overview.branches.find((b) => b.id === branch) ?? overview.branches[0]
  const tables = await Promise.all(
    overview.tables
      .filter((t) => t.active && t.branchId === branchInfo?.id)
      .map(async (t) => {
        const url = tableOrderUrl(t.tagCode)
        return { ...t, url, qr: await qrSvgDataUrl(url) }
      }),
  )

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <Button asChild variant="ghost" className="-ml-3 h-11">
            <Link href="/dashboard/orders/tables">
              <ArrowLeftIcon aria-hidden /> Tables
            </Link>
          </Button>
          <h1 className={PAGE_TITLE}>Print table tags</h1>
          <p className="text-muted-foreground">
            {branchInfo?.name} · {tables.length} {tables.length === 1 ? "tag" : "tags"} · two per A4 row. Cut along the dashed lines.
          </p>
        </div>
        {tables.length ? <PrintButton label="Print tags" /> : null}
      </div>
      {tables.length === 0 ? (
        <p className="rounded-2xl border bg-white p-6 text-sm text-muted-foreground">
          No tables switched on in this branch. Add or switch on a table first.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 print:grid-cols-2 print:gap-0">
          {tables.map((t) => (
            <li
              key={t.id}
              className="flex break-inside-avoid flex-col items-center [print-color-adjust:exact] rounded-3xl border bg-white p-8 text-center print:rounded-none print:border print:border-dashed print:border-black/30 print:p-6"
            >
              <p className="font-heading text-xl font-extrabold">{restaurant.name}</p>
              <p className="mt-1 text-sm text-muted-foreground">Scan to order · pay at the counter</p>
              {/* eslint-disable-next-line @next/next/no-img-element -- generated SVG data URL */}
              <img src={t.qr} alt={`QR code for ${t.label}`} width={200} height={200} className="my-5 size-48 print:size-[6cm]" />
              <p className="rounded-full bg-brand-lime px-4 py-1 text-sm font-bold text-brand-black print:border print:border-black">
                {t.label}
              </p>
              <p className="mt-3 text-xs break-all text-muted-foreground">{t.url.replace(/^https?:\/\//, "")}</p>
              <p className="mt-4 text-xs text-muted-foreground">Powered by Mooko</p>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
