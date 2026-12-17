import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { ArrowLeftIcon, QrCodeIcon } from "lucide-react"
import { EmptyState, ForbiddenState, NoRestaurantState, PAGE_TITLE } from "@/components/dashboard/page-states"
import { PrintButton } from "@/components/dashboard/print-button"
import { Button } from "@/components/ui/button"
import { getAccessPoints } from "@/features/access-points/queries"
import { tableOrderUrl } from "@/features/orders/table-url"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { QrPrintSkeleton } from "@/components/dashboard/page-skeletons"
import { isOrdersEnabled, listTables } from "@/lib/engines/order"
import { qrSvgDataUrl } from "@/lib/qr"

/** `?tables=<branch id>` prints that branch's table ordering tags (V2_ORDERS); otherwise QR cards. */
const tablesParam = (value: unknown) => (isOrdersEnabled() && typeof value === "string" && value ? value : null)

export async function generateMetadata({ searchParams }: PageProps<"/dashboard/qr/print">): Promise<Metadata> {
  return { title: tablesParam((await searchParams).tables) ? "Print table tags" : "Print table cards" }
}

/**
 * The one print view (UX audit Step 14): QR cards for the restaurant's codes, or one branch's
 * table ordering tags (was /dashboard/orders/tables/print). Two cards per A4 row.
 */
export default function PrintQrPage({ searchParams }: PageProps<"/dashboard/qr/print">) {
  return (
    <Suspense fallback={<QrPrintSkeleton />}>
      <PrintSheet searchParams={searchParams} />
    </Suspense>
  )
}

type Card = { id: string; label: string; url: string; qr: string }

async function PrintSheet({ searchParams }: Pick<PageProps<"/dashboard/qr/print">, "searchParams">) {
  const access = await getRestaurantAccess()
  if (access.kind === "no-restaurant") return <NoRestaurantState isAdmin={access.ctx.isAdmin} />
  if (access.kind === "forbidden") return <ForbiddenState />

  const { restaurant } = access.active
  const params = await searchParams
  const tables = tablesParam(params.tables)

  let cards: Card[]
  let tagline: string
  let summary: string
  if (tables) {
    const overview = await listTables(restaurant.id)
    if (!overview) return <ForbiddenState />
    const branch = overview.branches.find((b) => b.id === tables) ?? overview.branches[0]
    cards = await Promise.all(
      overview.tables
        .filter((t) => t.active && t.branchId === branch?.id)
        .map(async (t) => {
          const url = tableOrderUrl(t.tagCode)
          return { id: t.id, label: t.label, url, qr: await qrSvgDataUrl(url) }
        }),
    )
    tagline = "Scan to order · pay at the counter"
    summary = `${branch?.name ?? "Tables"} · ${cards.length} ${cards.length === 1 ? "tag" : "tags"}`
  } else {
    const only = typeof params.id === "string" ? params.id : null
    // Active QR codes only (NFC tags aren't printed); optionally a single one.
    cards = (await getAccessPoints(restaurant.id, restaurant.slug))
      .filter((p) => p.kind === "qr" && p.isActive && (!only || p.id === only))
      .map((p) => ({ id: p.id, label: p.label, url: p.url, qr: p.qrDataUrl }))
    tagline = "Scan for menu, Wi-Fi & feedback"
    summary = `${cards.length} ${cards.length === 1 ? "card" : "cards"}`
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <Button asChild variant="ghost" className="-ml-3 h-11">
            <Link href={tables ? "/dashboard/qr#tables" : "/dashboard/qr"}>
              <ArrowLeftIcon aria-hidden /> QR &amp; NFC
            </Link>
          </Button>
          <h1 className={PAGE_TITLE}>{tables ? "Print table tags" : "Print table cards"}</h1>
          <p className="text-muted-foreground">{summary} · two per A4 row. Cut along the dashed lines.</p>
        </div>
        {cards.length ? <PrintButton label={tables ? "Print tags" : "Print cards"} /> : null}
      </div>

      {cards.length === 0 ? (
        tables ? (
          <p className="rounded-2xl border bg-white p-6 text-sm text-muted-foreground">
            No tables switched on in this branch. Add or switch on a table first.
          </p>
        ) : (
          <EmptyState
            icon={<QrCodeIcon className="size-5" aria-hidden />}
            title="No active QR codes to print"
            body="Create a QR code first, or reactivate one."
            action={
              <Button asChild className="h-11">
                <Link href="/dashboard/qr">Go to QR &amp; NFC</Link>
              </Button>
            }
          />
        )
      ) : (
        <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 print:grid-cols-2 print:gap-0">
          {cards.map((c) => (
            <li
              key={c.id}
              className="flex break-inside-avoid flex-col items-center [print-color-adjust:exact] rounded-3xl border bg-white p-8 text-center print:rounded-none print:border print:border-dashed print:border-black/30 print:p-6 print:ring-0"
            >
              <p className="font-heading text-xl font-extrabold">{restaurant.name}</p>
              <p className="mt-1 text-sm text-muted-foreground">{tagline}</p>
              {/* eslint-disable-next-line @next/next/no-img-element -- generated SVG data URL */}
              <img src={c.qr} alt={`QR code for ${c.label}`} width={200} height={200} className="my-5 size-48 print:size-[6cm]" />
              <p className="rounded-full bg-brand-lime px-4 py-1 text-sm font-bold text-brand-black print:border print:border-black">
                {c.label}
              </p>
              <p className="mt-3 text-xs break-all text-muted-foreground">{c.url.replace(/^https?:\/\//, "")}</p>
              <p className="mt-4 text-xs text-muted-foreground">Powered by Mooko</p>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
