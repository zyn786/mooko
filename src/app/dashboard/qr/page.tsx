import type { Metadata } from "next"
import { Suspense } from "react"
import Link from "next/link"
import { NfcIcon, PrinterIcon, QrCodeIcon, TriangleAlertIcon } from "lucide-react"
import {
  EmptyState,
  ForbiddenState,
  NoRestaurantState,
  PageHeader,
  PageSkeleton,
} from "@/components/dashboard/page-states"
import { CopyButton } from "@/components/copy-button"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { appUrl } from "@/config/env"
import { AccessPointCard } from "@/features/access-points/components/access-point-card"
import { CreateAccessPointDialog } from "@/features/access-points/components/create-dialog"
import { getAccessPoints } from "@/features/access-points/queries"
import { getRestaurantAccess } from "@/features/restaurants/context"

export const metadata: Metadata = { title: "QR & NFC" }

export default function QrPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <QrContent />
    </Suspense>
  )
}

async function QrContent() {
  const access = await getRestaurantAccess()
  if (access.kind === "no-restaurant") return <NoRestaurantState isAdmin={access.ctx.isAdmin} />
  if (access.kind === "forbidden") return <ForbiddenState />

  const { restaurant } = access.active
  const points = await getAccessPoints(restaurant.id)
  const profileUrl = `${appUrl}/b/${restaurant.slug}`
  const live = restaurant.status === "active" && restaurant.isPublished
  const printable = appUrl.startsWith("https://")

  return (
    <>
      <PageHeader
        title="QR & NFC"
        description="Print QR codes for tables and counters, or write the link to NFC tags."
        actions={
          points.length ? (
            <>
              {points.some((p) => p.kind === "qr" && p.isActive) ? (
                <Button asChild variant="outline" className="h-11 bg-white">
                  <Link href="/dashboard/qr/print">
                    <PrinterIcon aria-hidden /> Print cards
                  </Link>
                </Button>
              ) : null}
              <CreateAccessPointDialog restaurantId={restaurant.id} />
            </>
          ) : null
        }
      />

      <div className="space-y-6">
        {!printable ? (
          <p className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            <TriangleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              Codes currently point to <strong>{appUrl}</strong> (development). Don&apos;t print them until the app
              runs on https://mooko.app.
            </span>
          </p>
        ) : null}
        {!live ? (
          <p className="rounded-xl border bg-white p-4 text-sm text-muted-foreground">
            Your page isn&apos;t live yet, so scans will show &ldquo;code not active&rdquo; until Mooko approves your
            restaurant and you publish it.
          </p>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle>Your restaurant link</CardTitle>
            <CardDescription>Share it anywhere — Instagram bio, WhatsApp, Google Business Profile.</CardDescription>
          </CardHeader>
          <CardContent className="flex min-w-0 gap-2">
            <code className="flex min-h-11 min-w-0 flex-1 items-center truncate rounded-lg border bg-muted px-3 text-sm">
              {profileUrl}
            </code>
            <CopyButton value={profileUrl} />
          </CardContent>
        </Card>

        {points.length === 0 ? (
          <EmptyState
            icon={<QrCodeIcon className="size-5" aria-hidden />}
            title="Create your first QR code"
            body="Each code gets its own short link, so you can see scans per table or counter — and replace a lost sticker without reprinting the rest."
            action={<CreateAccessPointDialog restaurantId={restaurant.id} triggerLabel="Create QR code" />}
          />
        ) : (
          <ul className="space-y-4">
            {points.map((ap) => (
              <li key={ap.id}>
                <AccessPointCard restaurantId={restaurant.id} ap={ap} />
              </li>
            ))}
          </ul>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <NfcIcon className="size-5" aria-hidden /> Writing an NFC tag
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
              <li>Create an NFC entry above and copy its link.</li>
              <li>Install a free NFC writer app (e.g. &ldquo;NFC Tools&rdquo;) on your phone.</li>
              <li>Choose Write → Add a record → URL, paste the link, and hold the tag to your phone.</li>
              <li>Test it: tap the tag with another phone. It should open your page — no app needed.</li>
            </ol>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
