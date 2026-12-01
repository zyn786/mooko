import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { ArrowLeftIcon, QrCodeIcon, TriangleAlertIcon } from "lucide-react"
import { EmptyState, ForbiddenState, NoRestaurantState, PageSkeleton } from "@/components/dashboard/page-states"
import { PrintButton } from "@/components/dashboard/print-button"
import { Button } from "@/components/ui/button"
import { appUrl } from "@/config/env"
import { getAccessPoints } from "@/features/access-points/queries"
import { getRestaurantAccess } from "@/features/restaurants/context"

export const metadata: Metadata = { title: "Print QR codes" }

export default function PrintQrPage({ searchParams }: PageProps<"/dashboard/qr/print">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PrintSheet searchParams={searchParams} />
    </Suspense>
  )
}

async function PrintSheet({ searchParams }: Pick<PageProps<"/dashboard/qr/print">, "searchParams">) {
  const access = await getRestaurantAccess()
  if (access.kind === "no-restaurant") return <NoRestaurantState isAdmin={access.ctx.isAdmin} />
  if (access.kind === "forbidden") return <ForbiddenState />

  const { restaurant } = access.active
  const { id } = await searchParams
  const only = typeof id === "string" ? id : null
  // Active QR codes only (NFC tags aren't printed); optionally a single one.
  const points = (await getAccessPoints(restaurant.id)).filter(
    (p) => p.kind === "qr" && p.isActive && (!only || p.id === only),
  )
  const devUrl = !appUrl.startsWith("https://")

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <Button asChild variant="ghost" className="-ml-3 h-11">
            <Link href="/dashboard/qr">
              <ArrowLeftIcon aria-hidden /> QR &amp; NFC
            </Link>
          </Button>
          <h1 className="text-2xl font-bold">Print table cards</h1>
          <p className="text-muted-foreground">
            {points.length} {points.length === 1 ? "card" : "cards"} · two per A4 row. Cut along the dashed lines.
          </p>
        </div>
        {points.length ? <PrintButton label="Print cards" /> : null}
      </div>

      {devUrl ? (
        <p className="mb-6 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 print:hidden">
          <TriangleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          These codes point to {appUrl} (development). Don&apos;t print them for real tables yet.
        </p>
      ) : null}

      {points.length === 0 ? (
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
      ) : (
        <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 print:grid-cols-2 print:gap-0">
          {points.map((p) => (
            <li
              key={p.id}
              className="flex break-inside-avoid flex-col items-center [print-color-adjust:exact] rounded-3xl bg-white p-8 text-center ring-1 ring-black/[0.06] print:rounded-none print:border print:border-dashed print:border-black/30 print:p-6 print:ring-0"
            >
              <p className="font-heading text-xl font-extrabold">{restaurant.name}</p>
              <p className="mt-1 text-sm text-muted-foreground">Scan for menu, Wi-Fi &amp; feedback</p>
              {/* eslint-disable-next-line @next/next/no-img-element -- generated SVG data URL */}
              <img
                src={p.qrDataUrl}
                alt={`QR code for ${p.label}`}
                width={200}
                height={200}
                className="my-5 size-48 print:size-[6cm]"
              />
              <p className="rounded-full bg-brand-lime px-4 py-1 text-sm font-bold text-brand-black print:border print:border-black">
                {p.label}
              </p>
              <p className="mt-3 text-xs break-all text-muted-foreground">{p.url.replace(/^https?:\/\//, "")}</p>
              <p className="mt-4 text-[0.6875rem] text-muted-foreground">Powered by Mooko</p>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
