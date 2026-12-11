import Link from "next/link"
import {
  AtSignIcon,
  EyeIcon,
  MessageSquareHeartIcon,
  NavigationIcon,
  PhoneIcon,
  ScanLineIcon,
  StarIcon,
  UsersIcon,
  UtensilsIcon,
  WifiIcon,
  type LucideIcon,
} from "lucide-react"
import { cn } from "cn"
import { SEGMENTED_TRACK, segmentClass } from "@/components/ui/segmented"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { LineChart } from "@/features/analytics/components/line-chart"
import { RatingBars } from "@/features/analytics/components/rating-bars"
import { StatTile } from "@/features/analytics/components/stat-tile"
import { EVENT_METRICS, METRICS, type EventMetric } from "@/features/analytics/metrics"
import { getAnalytics } from "@/features/analytics/queries"
import { percentChange, PRESETS, previousRange, resolveRange, type Preset } from "@/features/analytics/range"

const ACTION_ICONS: Record<EventMetric, LucideIcon> = {
  profile_view: EyeIcon,
  menu_view: UtensilsIcon,
  wifi_reveal: WifiIcon,
  review_click: StarIcon,
  directions_click: NavigationIcon,
  contact_click: PhoneIcon,
  social_click: AtSignIcon,
}

/**
 * One restaurant's analytics, as its owner sees them (same RPCs; RLS lets super admins read).
 * Feedback appears as numbers only: guests are told their messages go to the restaurant alone.
 */
export async function AnalyticsTab({
  restaurantId,
  timezone,
  preset,
  basePath,
}: {
  restaurantId: string
  timezone: string
  preset: Preset
  basePath: string
}) {
  const range = resolveRange({ range: String(preset) }, timezone)
  const prevRange = previousRange(range)
  const [data, prev] = await Promise.all([getAnalytics(restaurantId, range), getAnalytics(restaurantId, prevRange)])
  const t = data.totals
  const p = prev.totals
  const vs = `vs ${prevRange.label}`
  const spark = (k: "visitors" | "scans" | EventMetric) => data.series.map((d) => d[k])
  const maxAction = Math.max(1, ...EVENT_METRICS.map((m) => t[m]))
  const maxCode = Math.max(1, ...data.topAccessPoints.map((a) => a.scans))

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Date range" className={cn(SEGMENTED_TRACK, "w-full sm:w-auto")}>
          {PRESETS.map((n) => (
            <Link
              key={n}
              href={`${basePath}?tab=analytics&range=${n}`}
              aria-current={preset === n ? "true" : undefined}
              className={segmentClass(preset === n, "sm:flex-none")}
            >
              {n} days
            </Link>
          ))}
        </nav>
        <p className="text-xs text-muted-foreground">
          {range.label} · times in {timezone}
        </p>
      </div>

      <section aria-label="Totals" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {(["visitors", "scans", "profile_view", "menu_view", "wifi_reveal"] as const).map((k, i) => (
          <StatTile
            key={k}
            highlight={i === 0}
            icon={k === "visitors" ? UsersIcon : k === "scans" ? ScanLineIcon : ACTION_ICONS[k]}
            label={METRICS[k].label}
            value={t[k]}
            definition={METRICS[k].definition}
            change={percentChange(t[k], p[k])}
            changeLabel={vs}
            spark={spark(k)}
          />
        ))}
        <StatTile
          icon={MessageSquareHeartIcon}
          label={METRICS.rating.label}
          value={t.ratingAverage === null ? null : t.ratingAverage.toFixed(1)}
          suffix=" / 5"
          definition={`${METRICS.rating.definition} Based on ${t.feedback} feedback ${t.feedback === 1 ? "form" : "forms"}.`}
        />
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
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

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Guest actions</CardTitle>
            <CardDescription>With the change {vs}.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {EVENT_METRICS.map((m) => {
                const Icon = ACTION_ICONS[m]
                const change = percentChange(t[m], p[m])
                return (
                  <li key={m} className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-3 text-sm">
                    <span className="grid size-8 place-items-center rounded-lg bg-muted">
                      <Icon className="size-4" aria-hidden />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{METRICS[m].label}</span>
                      <span aria-hidden className="mt-1 block h-1.5 overflow-hidden rounded-full bg-muted">
                        <span
                          className="block h-full rounded-full bg-brand-black"
                          style={{ width: `${t[m] ? Math.max(3, Math.round((t[m] / maxAction) * 100)) : 0}%` }}
                        />
                      </span>
                    </span>
                    <span className="text-right tabular-nums">
                      <span className="block font-semibold">{t[m].toLocaleString("en-PK")}</span>
                      {change !== null ? (
                        <span className={cn("text-xs", change > 0 ? "text-emerald-700" : change < 0 ? "text-red-600" : "text-muted-foreground")}>
                          {change > 0 ? "↑" : change < 0 ? "↓" : "±"}
                          {Math.abs(change)}%
                        </span>
                      ) : null}
                    </span>
                  </li>
                )
              })}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top QR codes & NFC tags</CardTitle>
            <CardDescription>Scans per code in this period.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.topAccessPoints.length ? (
              <ol className="space-y-3 text-sm">
                {data.topAccessPoints.slice(0, 8).map((ap, i) => (
                  <li key={ap.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 font-medium">
                        <span className="min-w-0 truncate">{ap.label}</span>
                        <span className="shrink-0 text-xs text-muted-foreground uppercase">{ap.kind}</span>
                      </span>
                      <span aria-hidden className="mt-1 block h-1.5 overflow-hidden rounded-full bg-muted">
                        <span
                          className={cn("block h-full rounded-full", i === 0 ? "bg-brand-lime-strong" : "bg-brand-black/25")}
                          style={{ width: `${Math.max(4, Math.round((ap.scans / maxCode) * 100))}%` }}
                        />
                      </span>
                    </span>
                    <span className="font-semibold tabular-nums">{ap.scans.toLocaleString("en-PK")}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-muted-foreground">No scans in this period.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Feedback ratings</CardTitle>
            <CardDescription>
              {t.feedback.toLocaleString("en-PK")} {t.feedback === 1 ? "response" : "responses"}. Messages stay private to the
              restaurant.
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
    </div>
  )
}
