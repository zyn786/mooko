import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { cn } from "cn"
import { ForbiddenState, NoRestaurantState, PageHeader, PageSkeleton } from "@/components/dashboard/page-states"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { LineChart } from "@/features/analytics/components/line-chart"
import { RatingBars } from "@/features/analytics/components/rating-bars"
import { StatTile } from "@/features/analytics/components/stat-tile"
import { EVENT_METRICS, METRICS } from "@/features/analytics/metrics"
import { getAnalytics } from "@/features/analytics/queries"
import { formatDay, PRESETS, resolveRange, todayIn } from "@/features/analytics/range"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { getRestaurant } from "@/features/restaurants/queries"

export const metadata: Metadata = { title: "Analytics" }

export default function AnalyticsPage({ searchParams }: PageProps<"/dashboard/analytics">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AnalyticsContent searchParams={searchParams} />
    </Suspense>
  )
}

async function AnalyticsContent({ searchParams }: Pick<PageProps<"/dashboard/analytics">, "searchParams">) {
  const access = await getRestaurantAccess()
  if (access.kind === "no-restaurant") return <NoRestaurantState isAdmin={access.ctx.isAdmin} />
  if (access.kind === "forbidden") return <ForbiddenState />

  const restaurant = await getRestaurant(access.active.restaurant.id)
  if (!restaurant) return <ForbiddenState />
  const range = resolveRange(await searchParams, restaurant.timezone)
  const data = await getAnalytics(restaurant.id, range)
  const t = data.totals
  const today = todayIn(restaurant.timezone)

  return (
    <>
      <PageHeader title="Analytics" description={`${range.label} · times in ${restaurant.timezone}`} />

      {/* Filters: one row above everything they scope. */}
      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <nav aria-label="Date range" className="flex gap-2">
          {PRESETS.map((p) => (
            <Link
              key={p}
              href={`/dashboard/analytics?range=${p}`}
              aria-current={range.preset === p ? "true" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium",
                range.preset === p ? "border-brand-black bg-brand-black text-white" : "bg-white hover:bg-muted",
              )}
            >
              {p} days
            </Link>
          ))}
        </nav>
        <form method="get" className="flex flex-wrap items-end gap-2" aria-label="Custom date range">
          <label className="text-sm">
            <span className="mb-1 block text-muted-foreground">From</span>
            <Input type="date" name="from" defaultValue={range.from} max={today} required className="h-11 w-40 bg-white" />
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-muted-foreground">To</span>
            <Input type="date" name="to" defaultValue={range.to} max={today} required className="h-11 w-40 bg-white" />
          </label>
          <Button type="submit" variant="outline" className="h-11 bg-white">
            Apply
          </Button>
        </form>
      </div>

      <section aria-label="Totals" className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <StatTile label={METRICS.visitors.label} value={t.visitors} definition={METRICS.visitors.definition} />
        <StatTile label={METRICS.scans.label} value={t.scans} definition={METRICS.scans.definition} />
        <StatTile label={METRICS.menu_view.label} value={t.menu_view} definition={METRICS.menu_view.definition} />
        <StatTile label={METRICS.wifi_reveal.label} value={t.wifi_reveal} definition={METRICS.wifi_reveal.definition} />
        <StatTile label={METRICS.review_click.label} value={t.review_click} definition={METRICS.review_click.definition} />
        <StatTile
          label={METRICS.rating.label}
          value={t.ratingAverage === null ? null : t.ratingAverage.toFixed(1)}
          suffix=" / 5"
          definition={`${METRICS.rating.definition} Based on ${t.feedback} feedback ${t.feedback === 1 ? "form" : "forms"}.`}
        />
      </section>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Visitors per day</CardTitle>
            <CardDescription>{METRICS.visitors.definition}</CardDescription>
          </CardHeader>
          <CardContent>
            <LineChart label="Visitors per day" unit="visitors" points={data.series.map((d) => ({ day: d.day, value: d.visitors }))} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>QR & NFC scans per day</CardTitle>
            <CardDescription>{METRICS.scans.definition}</CardDescription>
          </CardHeader>
          <CardContent>
            <LineChart label="QR and NFC scans per day" unit="scans" points={data.series.map((d) => ({ day: d.day, value: d.scans }))} />
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Top QR codes & NFC tags</CardTitle>
            <CardDescription>Scans per code in this period.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.topAccessPoints.length ? (
              <ol className="divide-y text-sm">
                {data.topAccessPoints.map((ap) => (
                  <li key={ap.id} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="min-w-0 truncate">
                      {ap.label} <span className="text-muted-foreground uppercase">· {ap.kind}</span>
                    </span>
                    <span className="font-semibold tabular-nums">{ap.scans.toLocaleString("en-PK")}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-muted-foreground">
                No scans in this period. <Link href="/dashboard/qr" className="underline underline-offset-4">Create a QR code</Link>.
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Feedback ratings</CardTitle>
            <CardDescription>
              {t.feedback.toLocaleString("en-PK")} {t.feedback === 1 ? "response" : "responses"} in this period.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {t.feedback ? (
              <RatingBars distribution={data.ratingDistribution} />
            ) : (
              <p className="text-sm text-muted-foreground">No feedback in this period.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Guest actions</CardTitle>
          <CardDescription>Totals for this period.</CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {EVENT_METRICS.map((m) => (
              <div key={m} className="flex items-baseline justify-between gap-3 border-b pb-2">
                <dt className="text-sm">
                  {METRICS[m].label}
                  <span className="block text-xs text-muted-foreground">{METRICS[m].definition}</span>
                </dt>
                <dd className="font-heading text-lg font-bold tabular-nums">{t[m].toLocaleString("en-PK")}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      <details className="mt-4 rounded-xl border bg-white">
        <summary className="flex min-h-12 cursor-pointer items-center px-4 font-medium">Daily table</summary>
        <div className="overflow-x-auto border-t">
          <table className="w-full min-w-[640px] text-sm">
            <caption className="sr-only">Daily analytics for {range.label}</caption>
            <thead className="bg-muted/50 text-left">
              <tr>
                <th scope="col" className="px-4 py-2 font-medium">Day</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Visitors</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Scans</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Page</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Menu</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Wi-Fi</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Reviews</th>
                <th scope="col" className="px-4 py-2 text-right font-medium">Feedback</th>
              </tr>
            </thead>
            <tbody>
              {[...data.series].reverse().map((d) => (
                <tr key={d.day} className="border-t">
                  <th scope="row" className="px-4 py-2 text-left font-normal">{formatDay(d.day)}</th>
                  <td className="px-3 py-2 text-right tabular-nums">{d.visitors}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{d.scans}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{d.profile_view}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{d.menu_view}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{d.wifi_reveal}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{d.review_click}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{d.feedback}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      <p className="mt-6 text-xs text-muted-foreground">
        Mooko counts anonymously: no cookies, no names, and IP addresses are never stored. Sales, revenue and
        repeat-visit numbers aren&apos;t shown because Mooko doesn&apos;t have reliable data for them.
      </p>
    </>
  )
}
