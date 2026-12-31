import Link from "next/link"
import { ChevronRightIcon, EyeIcon, MessageSquareHeartIcon, ScanLineIcon, UsersIcon } from "lucide-react"
import { cn } from "cn"
import { SEGMENTED_TRACK, segmentClass } from "@/components/ui/segmented"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { LineChart } from "@/features/analytics/components/line-chart"
import { StatTile } from "@/features/analytics/components/stat-tile"
import { percentChange, PRESETS, type Preset } from "@/features/analytics/range"
import type { Breakdown } from "@/features/super-admin/platform-analytics-core"
import { getPlatformAnalytics } from "@/features/super-admin/platform-analytics"

const num = (n: number) => n.toLocaleString("en-PK")
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)

/** Horizontal bars: restaurants and visitors per city or category (top 6, the rest summed). */
function BreakdownCard({ title, rows }: { title: string; rows: Breakdown[] }) {
  const top = rows.slice(0, 6)
  const rest = rows.slice(6)
  const shown: Breakdown[] = rest.length
    ? [
        ...top,
        {
          label: `${rest.length} more`,
          restaurants: rest.reduce((s, r) => s + r.restaurants, 0),
          visitors: rest.reduce((s, r) => s + r.visitors, 0),
          scans: rest.reduce((s, r) => s + r.scans, 0),
        },
      ]
    : top
  const max = Math.max(1, ...shown.map((r) => r.visitors))
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>Restaurants, and visitors in this period.</CardDescription>
      </CardHeader>
      <CardContent>
        {shown.length ? (
          <ul className="space-y-3 text-sm">
            {shown.map((r, i) => (
              <li key={r.label + i}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 truncate font-medium">{r.label}</span>
                  <span className="shrink-0 text-muted-foreground tabular-nums">
                    {num(r.restaurants)} {r.restaurants === 1 ? "restaurant" : "restaurants"} ·{" "}
                    <span className="font-semibold text-foreground">{num(r.visitors)}</span>
                  </span>
                </div>
                <span aria-hidden className="mt-1 block h-1.5 overflow-hidden rounded-full bg-muted">
                  <span
                    className={cn("block h-full rounded-full", i === 0 && r.visitors > 0 ? "bg-brand-lime-strong" : "bg-brand-black/25")}
                    style={{ width: `${r.visitors ? Math.max(3, Math.round((r.visitors / max) * 100)) : 0}%` }}
                  />
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No restaurants yet.</p>
        )}
      </CardContent>
    </Card>
  )
}

/** Guest activity across all restaurants: totals vs the previous period, daily charts, leaders, mix. */
export async function PlatformActivity({ preset }: { preset: Preset }) {
  const a = await getPlatformAnalytics(preset)
  const t = a.totals
  const p = a.previous
  const vs = `vs ${a.previousLabel}`
  const top = a.restaurants.filter((r) => r.visitors + r.scans + r.feedback > 0).slice(0, 8)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Date range" className={cn(SEGMENTED_TRACK, "w-full sm:w-auto")}>
          {PRESETS.map((n) => (
            <Link
              key={n}
              href={n === 30 ? "/super-admin" : `/super-admin?range=${n}`}
              scroll={false}
              aria-current={preset === n ? "true" : undefined}
              className={segmentClass(preset === n, "sm:flex-none")}
            >
              {n} days
            </Link>
          ))}
        </nav>
        <p className="text-xs text-muted-foreground">
          {a.range.label} · {num(a.activeRestaurants)} of {num(a.restaurants.length)} restaurants had guests
        </p>
      </div>

      <section aria-label="Totals" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          highlight
          icon={UsersIcon}
          label="Visitors"
          value={t.visitors}
          change={percentChange(t.visitors, p.visitors)}
          changeLabel={vs}
          spark={a.series.map((d) => d.visitors)}
          definition="Estimated guests per restaurant per day, added up across restaurants."
        />
        <StatTile
          icon={ScanLineIcon}
          label="QR & NFC scans"
          value={t.scans}
          change={percentChange(t.scans, p.scans)}
          changeLabel={vs}
          spark={a.series.map((d) => d.scans)}
          definition="Scans of every Mooko code and tag."
        />
        <StatTile
          icon={EyeIcon}
          label="Page views"
          value={t.pageViews}
          change={percentChange(t.pageViews, p.pageViews)}
          changeLabel={vs}
          spark={a.series.map((d) => d.pageViews)}
          definition={`Restaurant page opens. Menu opened ${num(t.menuViews)} times.`}
        />
        <StatTile
          icon={MessageSquareHeartIcon}
          label="Feedback"
          value={t.feedback}
          change={percentChange(t.feedback, p.feedback)}
          changeLabel={vs}
          definition={
            t.ratingAverage === null
              ? "Private feedback forms sent to restaurants. Messages stay with the restaurant."
              : `Average rating ${t.ratingAverage.toFixed(1)} / 5. Messages stay with the restaurant.`
          }
        />
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Visitors per day</CardTitle>
            <CardDescription>All restaurants, Pakistan time.</CardDescription>
          </CardHeader>
          <CardContent>
            <LineChart label="Visitors per day" unit="visitors" points={a.series.map((d) => ({ day: d.day, value: d.visitors }))} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Scans per day</CardTitle>
            <CardDescription>QR codes and NFC tags.</CardDescription>
          </CardHeader>
          <CardContent>
            <LineChart label="Scans per day" unit="scans" points={a.series.map((d) => ({ day: d.day, value: d.scans }))} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Most visited restaurants</CardTitle>
          <CardDescription>{a.range.label}. Opens the restaurant&apos;s analytics.</CardDescription>
        </CardHeader>
        <CardContent>
          {top.length ? (
            <ol className="divide-y">
              {top.map((r, i) => (
                <li key={r.id}>
                  <Link
                    href={`/super-admin/restaurants/${r.id}?tab=analytics${preset === 30 ? "" : `&range=${preset}`}`}
                    className="group grid min-h-14 grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-3 py-2 text-sm md:grid-cols-[1.5rem_minmax(0,1fr)_repeat(3,5.5rem)_1rem]"
                  >
                    <span className="font-semibold text-muted-foreground tabular-nums">{i + 1}</span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{r.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {[r.city, r.category].filter(Boolean).join(" · ") || r.slug}
                        {/* Phones: the other numbers on the second line. */}
                        <span className="md:hidden">
                          {" "}
                          · {num(r.scans)} {plural(r.scans, "scan", "scans")}
                          {r.ratingAverage !== null ? ` · ★ ${r.ratingAverage.toFixed(1)}` : ""}
                        </span>
                      </span>
                    </span>
                    <span className="text-right tabular-nums">
                      <span className="font-semibold">{num(r.visitors)}</span>
                      <span className="block text-xs text-muted-foreground">{plural(r.visitors, "visitor", "visitors")}</span>
                    </span>
                    <span className="hidden text-right tabular-nums md:block">
                      <span className="font-semibold">{num(r.scans)}</span>
                      <span className="block text-xs text-muted-foreground">{plural(r.scans, "scan", "scans")}</span>
                    </span>
                    <span className="hidden text-right tabular-nums md:block">
                      <span className="font-semibold">{r.ratingAverage === null ? "–" : r.ratingAverage.toFixed(1)}</span>
                      <span className="block text-xs text-muted-foreground">
                        {r.feedback ? `${num(r.feedback)} ${plural(r.feedback, "rating", "ratings")}` : "no ratings"}
                      </span>
                    </span>
                    <ChevronRightIcon
                      className="hidden size-4 text-muted-foreground group-hover:text-foreground md:block"
                      aria-hidden
                    />
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted-foreground">No guest activity in this period.</p>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <BreakdownCard title="By city" rows={a.byCity} />
        <BreakdownCard title="By category" rows={a.byCategory} />
      </div>
    </div>
  )
}
