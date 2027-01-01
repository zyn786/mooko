import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import {
  ArrowRightIcon,
  AtSignIcon,
  CalendarIcon,
  DownloadIcon,
  EyeIcon,
  MessageSquareHeartIcon,
  NavigationIcon,
  NfcIcon,
  PhoneIcon,
  QrCodeIcon,
  ScanLineIcon,
  StarIcon,
  UsersIcon,
  UtensilsIcon,
  WifiIcon,
  type LucideIcon,
} from "lucide-react"
import { cn } from "cn"
import { ForbiddenState, NoRestaurantState, PageHeader } from "@/components/dashboard/page-states"
import { Button } from "@/components/ui/button"
import { SEGMENTED_TRACK, segmentClass } from "@/components/ui/segmented"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { GuestSection } from "@/features/analytics/components/guest-section"
import { LineChart } from "@/features/analytics/components/line-chart"
import { RatingBars } from "@/features/analytics/components/rating-bars"
import { StatTile } from "@/features/analytics/components/stat-tile"
import { EVENT_METRICS, METRICS, type EventMetric } from "@/features/analytics/metrics"
import { getAnalytics } from "@/features/analytics/queries"
import {
  formatDay,
  percentChange,
  presetLabel,
  previousRange,
  RANGE_PRESETS,
  rangeNotice,
  resolveRange,
  todayIn,
} from "@/features/analytics/range"
import { MetricGlossary, type Term } from "@/features/analytics/components/metric-glossary"
import { GUEST_TERMS } from "@/features/analytics/components/guest-section"
import { ORDER_TERMS } from "@/features/analytics/components/order-section"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { getRestaurant } from "@/features/restaurants/queries"
import { OrderSection } from "@/features/analytics/components/order-section"
import { getGuestSummary, getOrderNumbers, isAnalyticsEnabled, type GuestSummary } from "@/lib/engines/analytics"
import { isLoyaltyEnabled } from "@/lib/engines/loyalty"
import { isOrdersEnabled } from "@/lib/engines/order"
import { AnalyticsSkeleton } from "@/components/dashboard/page-skeletons"

export const metadata: Metadata = { title: "Analytics" }

export default function AnalyticsPage({ searchParams }: PageProps<"/dashboard/analytics">) {
  return (
    <Suspense fallback={<AnalyticsSkeleton />}>
      <AnalyticsContent searchParams={searchParams} />
    </Suspense>
  )
}

const ACTION_ICONS: Record<EventMetric, LucideIcon> = {
  profile_view: EyeIcon,
  menu_view: UtensilsIcon,
  wifi_reveal: WifiIcon,
  review_click: StarIcon,
  directions_click: NavigationIcon,
  contact_click: PhoneIcon,
  social_click: AtSignIcon,
}

const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Current and previous period; a branch the caller may not see falls back to all their branches. */
async function guestNumbers(
  restaurantId: string,
  range: { from: string; to: string },
  prevRange: { from: string; to: string },
  branchId: string | null,
): Promise<{ current: GuestSummary; previous: GuestSummary | null; branchId: string | null } | null> {
  let branch = branchId
  let current = await getGuestSummary(restaurantId, range, branch)
  if (!current.ok && branch) {
    branch = null
    current = await getGuestSummary(restaurantId, range, null)
  }
  if (!current.ok) return null
  const previous = await getGuestSummary(restaurantId, prevRange, branch)
  return { current: current.data, previous: previous.ok ? previous.data : null, branchId: branch }
}

async function AnalyticsContent({ searchParams }: Pick<PageProps<"/dashboard/analytics">, "searchParams">) {
  const access = await getRestaurantAccess()
  if (access.kind === "no-restaurant") return <NoRestaurantState isAdmin={access.ctx.isAdmin} />
  if (access.kind === "forbidden") return <ForbiddenState />

  const { id, timezone } = access.active.restaurant
  const params = await searchParams
  const range = resolveRange(params, timezone)
  const notice = rangeNotice(params, range)
  const exportHref = `/api/analytics/export?${
    range.preset ? `range=${range.preset}` : `from=${range.from}&to=${range.to}`
  }`
  const prevRange = previousRange(range)
  // V2 (M7): guest and loyalty rollups, optionally for one branch (?branch=<id>).
  const v2 = isAnalyticsEnabled()
  const branchParam = typeof params.branch === "string" && UUID_RE.test(params.branch) ? params.branch : null
  // Restaurant row, current and previous period in one batch; the previous one only feeds the "vs" badges.
  const [restaurant, data, prev, guests] = await Promise.all([
    getRestaurant(id),
    getAnalytics(id, range),
    getAnalytics(id, prevRange),
    v2 ? guestNumbers(id, range, prevRange, branchParam) : null,
  ])
  if (!restaurant) return <ForbiddenState />
  // V2 (M8): table-order numbers for the same range and branch as the guest numbers.
  const orderNumbers =
    guests && isOrdersEnabled()
      ? await Promise.all([
          getOrderNumbers(id, range, guests.branchId),
          getOrderNumbers(id, prevRange, guests.branchId),
        ])
      : null
  const orders = orderNumbers?.[0].ok
    ? { current: orderNumbers[0].data, previous: orderNumbers[1].ok ? orderNumbers[1].data : null }
    : null
  const orderWhere = guests
    ? (guests.current.branches.find((b) => b.id === guests.branchId)?.name ??
      (guests.current.scoped ? "your branches" : "all branches"))
    : ""
  const t = data.totals
  const p = prev.totals
  const today = todayIn(restaurant.timezone)
  const vs = `vs ${prevRange.label}`
  const spark = (k: "visitors" | "scans" | EventMetric) => data.series.map((d) => d[k])

  // Plain-language highlights, only from numbers we actually have.
  const busiest = data.series.reduce<(typeof data.series)[number] | null>(
    (best, d) => (d.visitors > (best?.visitors ?? 0) ? d : best),
    null,
  )
  const topCode = data.topAccessPoints[0]
  const menuShare = t.profile_view ? Math.round((t.menu_view / t.profile_view) * 100) : null
  const multiDay = range.days > 1
  const insights = [
    busiest && multiDay
      ? {
          icon: CalendarIcon,
          title: "Busiest day",
          body: `${weekday.format(new Date(`${busiest.day}T00:00:00Z`))} · ${busiest.visitors.toLocaleString("en-PK")} ${busiest.visitors === 1 ? "visitor" : "visitors"}`,
        }
      : null,
    topCode
      ? {
          icon: topCode.kind === "nfc" ? NfcIcon : QrCodeIcon,
          title: "Most-used code",
          body: `${topCode.label} · ${topCode.scans.toLocaleString("en-PK")} ${topCode.scans === 1 ? "scan" : "scans"}`,
        }
      : null,
    menuShare !== null
      ? {
          icon: UtensilsIcon,
          title: "Menu opens",
          body: `${Math.min(menuShare, 999)} per 100 page views`,
        }
      : null,
  ].filter((x) => x !== null)
  // Every definition once, in "What the numbers mean" (guest actions explain themselves inline).
  const terms: Term[] = [
    ...(["visitors", "scans", "menu_view"] as const).map((k) => ({ term: METRICS[k].label, definition: METRICS[k].definition })),
    {
      term: METRICS.rating.label,
      definition: `${METRICS.rating.definition} Based on ${t.feedback} feedback ${t.feedback === 1 ? "form" : "forms"}.`,
    },
    ...(guests ? GUEST_TERMS : []),
    ...(orders ? ORDER_TERMS : []),
  ]
  const maxAction = Math.max(1, ...EVENT_METRICS.map((m) => t[m]))
  const maxCode = Math.max(1, ...data.topAccessPoints.map((a) => a.scans))

  return (
    <>
      <PageHeader
        title="Analytics"
        description={`${range.label} · times in ${restaurant.timezone}`}
        actions={
          <Button asChild variant="outline" className="h-11 bg-white">
            {/* Same range as shown; a plain download link (no JS needed). */}
            <a href={exportHref} download>
              <DownloadIcon aria-hidden /> Download CSV
            </a>
          </Button>
        }
      />

      {/* Filters: segmented presets + custom dates, one bar. */}
      <div className="mb-6 flex flex-col gap-3 rounded-2xl bg-white p-2 border lg:flex-row lg:items-center lg:justify-between lg:pr-3">
        <nav aria-label="Date range" className={SEGMENTED_TRACK}>
          {RANGE_PRESETS.map((preset) => (
            <Link
              key={preset}
              href={`/dashboard/analytics?range=${preset}${guests?.branchId ? `&branch=${guests.branchId}` : ""}`}
              aria-current={range.preset === preset ? "true" : undefined}
              className={segmentClass(range.preset === preset, "lg:flex-none")}
            >
              {presetLabel(preset)}
            </Link>
          ))}
        </nav>
        <form
          method="get"
          className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2 max-[389px]:grid-cols-2 lg:w-[28rem]"
          aria-label="Custom date range"
        >
          {guests?.branchId ? <input type="hidden" name="branch" value={guests.branchId} /> : null}
          {(
            [
              ["from", "From", range.from],
              ["to", "To", range.to],
            ] as const
          ).map(([name, text, value]) => (
            <label
              key={name}
              // Phones: no calendar icon, or the year is cut off; the whole field opens the picker.
              className="relative flex h-14 min-w-0 cursor-text flex-col justify-center rounded-xl border bg-white px-3 transition-colors focus-within:border-brand-black focus-within:ring-2 focus-within:ring-ring/30 hover:border-brand-black/30"
            >
              <span className="text-xs leading-none font-semibold text-muted-foreground lg:text-[0.6875rem] lg:tracking-wide lg:uppercase">
                {text}
              </span>
              <input
                type="date"
                name={name}
                defaultValue={value}
                max={today}
                required
                className="mt-1 w-full min-w-0 bg-transparent text-base font-semibold lg:text-sm tabular-nums outline-none [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-60 max-sm:[&::-webkit-calendar-picker-indicator]:absolute max-sm:[&::-webkit-calendar-picker-indicator]:inset-0 max-sm:[&::-webkit-calendar-picker-indicator]:size-auto max-sm:[&::-webkit-calendar-picker-indicator]:opacity-0"
              />
            </label>
          ))}
          <Button type="submit" size="icon" className="size-12 rounded-full max-[389px]:col-span-2 max-[389px]:w-full" aria-label="Apply dates" title="Apply dates">
            <span className="min-[390px]:hidden">Apply</span>
            <ArrowRightIcon aria-hidden />
          </Button>
        </form>
      </div>
      {notice ? (
        <p role="status" className="-mt-3 mb-6 text-sm text-muted-foreground">
          {notice}
        </p>
      ) : null}

      {/* Headline numbers only; Wi-Fi, reviews and the other guest actions are in "Guest actions". */}
      <section aria-label="Totals" className="rise grid grid-cols-2 gap-3 md:grid-cols-4 [--i:1]">
        <StatTile
          highlight
          icon={UsersIcon}
          label={METRICS.visitors.label}
          value={t.visitors}
          change={percentChange(t.visitors, p.visitors)}
          changeLabel={vs}
          spark={spark("visitors")}
        />
        <StatTile
          icon={ScanLineIcon}
          label={METRICS.scans.label}
          value={t.scans}
          change={percentChange(t.scans, p.scans)}
          changeLabel={vs}
          spark={spark("scans")}
        />
        <StatTile
          icon={UtensilsIcon}
          label={METRICS.menu_view.label}
          value={t.menu_view}
          change={percentChange(t.menu_view, p.menu_view)}
          changeLabel={vs}
          spark={spark("menu_view")}
        />
        <StatTile
          icon={MessageSquareHeartIcon}
          label={METRICS.rating.label}
          value={t.ratingAverage === null ? null : t.ratingAverage.toFixed(1)}
          suffix=" / 5"
        />
      </section>

      {[t.visitors, t.scans, t.menu_view].every(
        (v, i) => percentChange(v, [p.visitors, p.scans, p.menu_view][i]!) === null,
      ) ? (
        <p className="mt-3 text-xs text-muted-foreground">
          No data from {prevRange.label} yet, so changes against the previous period will show up later.
        </p>
      ) : null}

      {insights.length ? (
        <ul aria-label="Highlights" className="rise mt-4 grid gap-3 sm:grid-cols-3 [--i:2]">
          {insights.map((i) => (
            <li key={i.title} className="flex min-w-0 items-center gap-3 rounded-2xl bg-white p-4 border">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-lime text-brand-black">
                <i.icon className="size-4" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block text-xs text-muted-foreground">{i.title}</span>
                <span className="block text-sm font-semibold break-words">{i.body}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {/* Per-day charts need more than one day. */}
      {multiDay ? (
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Visitors per day</CardTitle>
            <CardDescription>{METRICS.visitors.definition}</CardDescription>
          </CardHeader>
          <CardContent>
            <LineChart
              label="Visitors per day"
              unit="visitors"
              points={data.series.map((d) => ({ day: d.day, value: d.visitors }))}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>QR & NFC scans per day</CardTitle>
            <CardDescription>{METRICS.scans.definition}</CardDescription>
          </CardHeader>
          <CardContent>
            <LineChart
              label="QR and NFC scans per day"
              unit="scans"
              points={data.series.map((d) => ({ day: d.day, value: d.scans }))}
            />
          </CardContent>
        </Card>
      </div>
      ) : null}

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div>
              <CardTitle>Top QR codes & NFC tags</CardTitle>
              <CardDescription>Scans per code in this period.</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm" className="-mt-1 shrink-0">
              <Link href="/dashboard/qr">
                Manage <ArrowRightIcon aria-hidden />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {data.topAccessPoints.length ? (
              <ol className="space-y-3 text-sm">
                {data.topAccessPoints.slice(0, 8).map((ap, i) => (
                  <li key={ap.id} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-3">
                    <span
                      className={cn(
                        "grid size-6 place-items-center rounded-full text-xs font-bold",
                        i === 0 ? "bg-brand-lime text-brand-black" : "bg-muted text-muted-foreground",
                      )}
                    >
                      {i + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 font-medium">
                        <span className="min-w-0 break-words">{ap.label}</span>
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
              <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-8 text-center">
                <QrCodeIcon className="size-6 text-muted-foreground" aria-hidden />
                <p className="text-sm text-muted-foreground">No scans in this period.</p>
                <Button asChild variant="outline" size="sm" className="bg-white">
                  <Link href="/dashboard/qr">Create a QR code</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div>
              <CardTitle>Feedback ratings</CardTitle>
              <CardDescription>
                {t.feedback.toLocaleString("en-PK")} {t.feedback === 1 ? "response" : "responses"} in this period.
              </CardDescription>
            </div>
            {t.ratingAverage !== null ? (
              <span className="shrink-0 rounded-xl bg-brand-lime px-3 py-1.5 text-right">
                <span className="block font-heading text-xl leading-none font-extrabold tabular-nums">
                  {t.ratingAverage.toFixed(1)}
                </span>
                <span className="text-xs font-semibold text-brand-black/75">average</span>
              </span>
            ) : null}
          </CardHeader>
          <CardContent>
            {t.feedback ? (
              <RatingBars distribution={data.ratingDistribution} />
            ) : (
              <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-8 text-center">
                <MessageSquareHeartIcon className="size-6 text-muted-foreground" aria-hidden />
                <p className="text-sm text-muted-foreground">No feedback in this period.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Guest actions</CardTitle>
          <CardDescription>What guests did on your page in this period, with the change {vs}.</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-x-8 gap-y-4 md:grid-cols-2">
            {EVENT_METRICS.map((m) => {
              const Icon = ACTION_ICONS[m]
              const change = percentChange(t[m], p[m])
              return (
                <li key={m} className="grid grid-cols-[2.25rem_minmax(0,1fr)_3.5rem] items-start gap-3">
                  <span className="grid size-9 place-items-center rounded-xl bg-muted">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{METRICS[m].label}</span>
                    <span className="block text-xs leading-snug text-muted-foreground">{METRICS[m].definition}</span>
                    <span aria-hidden className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-muted">
                      <span
                        className="block h-full rounded-full bg-brand-black"
                        style={{ width: `${t[m] ? Math.max(3, Math.round((t[m] / maxAction) * 100)) : 0}%` }}
                      />
                    </span>
                  </span>
                  <span className="pt-0.5 text-right">
                    <span className="block font-heading text-lg leading-tight font-bold tabular-nums">
                      {t[m].toLocaleString("en-PK")}
                    </span>
                    {change !== null ? (
                      <span
                        className={cn(
                          "text-xs font-semibold tabular-nums",
                          change > 0 ? "text-emerald-700" : change < 0 ? "text-red-600" : "text-muted-foreground",
                        )}
                      >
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
      {multiDay ? (
      <details className="mt-4 rounded-2xl bg-white border">
        <summary className="flex min-h-12 cursor-pointer items-center px-4 font-medium">Daily table</summary>
        <div className="overflow-x-auto border-t">
          <table className="w-full min-w-[640px] text-sm">
            <caption className="sr-only">Daily analytics for {range.label}</caption>
            <thead className="bg-muted/50 text-left">
              <tr>
                <th scope="col" className="px-4 py-2 font-medium">
                  Day
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  Visitors
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  Scans
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  Page
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  Menu
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  Wi-Fi
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  Reviews
                </th>
                <th scope="col" className="px-4 py-2 text-right font-medium">
                  Feedback
                </th>
              </tr>
            </thead>
            <tbody>
              {[...data.series].reverse().map((d) => (
                <tr key={d.day} className="border-t">
                  <th scope="row" className="px-4 py-2 text-left font-normal">
                    {formatDay(d.day)}
                  </th>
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
      ) : null}

      {guests ? (
        <GuestSection
          summary={guests.current}
          previous={guests.previous}
          vsLabel={vs}
          branchId={guests.branchId}
          branchHref={(branch) =>
            `/dashboard/analytics?${range.preset ? `range=${range.preset}` : `from=${range.from}&to=${range.to}`}${branch ? `&branch=${branch}` : ""}`
          }
          loyalty={isLoyaltyEnabled()}
        />
      ) : null}

      {orders ? <OrderSection numbers={orders.current} previous={orders.previous} vsLabel={vs} where={orderWhere} /> : null}

      <MetricGlossary terms={terms} />

      <p className="mt-6 flex items-start gap-2 text-xs text-muted-foreground">
        {orders
          ? "Page numbers above are anonymous: no cookies, no names, and IP addresses are never stored. Guest numbers count only guests who chose a Mooko profile, and show counts, never people. Revenue counts only table orders placed in Mooko and marked paid at the counter, not your other sales."
          : guests
          ? "Page numbers above are anonymous: no cookies, no names, and IP addresses are never stored. Guest numbers count only guests who chose a Mooko profile, and show counts, never people. Sales and revenue aren't shown because Mooko doesn't have reliable data for them."
          : "Mooko counts anonymously: no cookies, no names, and IP addresses are never stored. Sales, revenue and repeat-visit numbers aren't shown because Mooko doesn't have reliable data for them."}
      </p>
    </>
  )
}
