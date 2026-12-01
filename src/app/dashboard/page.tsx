import Link from "next/link"
import { redirect } from "next/navigation"
import { Suspense } from "react"
import {
  ArrowRightIcon,
  CheckCircle2Icon,
  CircleIcon,
  MapPinIcon,
  MessageSquareHeartIcon,
  QrCodeIcon,
  StarIcon,
  StoreIcon,
  UtensilsIcon,
} from "lucide-react"
import { cn } from "cn"
import { LivePreview } from "@/components/dashboard/live-preview"
import { ForbiddenState, NoRestaurantState, PageHeader, PageSkeleton } from "@/components/dashboard/page-states"
import { ViewPublicPage } from "@/components/dashboard/view-public-page"
import { InstallCard } from "@/components/pwa/install-card"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { StatTile } from "@/features/analytics/components/stat-tile"
import { METRICS } from "@/features/analytics/metrics"
import { getAnalytics } from "@/features/analytics/queries"
import { resolveRange } from "@/features/analytics/range"
import { getBranches } from "@/features/branches/queries"
import { getFeedbackPage, getFeedbackSummary } from "@/features/feedback/queries"
import { getMenuForDashboard } from "@/features/menu/queries"
import { hasAnyHours, parseOpeningHours } from "@/features/public-page/hours"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { getRestaurant, type RestaurantStatus } from "@/features/restaurants/queries"

export default function DashboardOverviewPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Overview />
    </Suspense>
  )
}

const STATUS: Record<RestaurantStatus, { label: string; body: string }> = {
  pending: {
    label: "Pending approval",
    body: "Finish your profile. Your page goes live once Mooko approves the restaurant and you publish it.",
  },
  active: { label: "Approved", body: "Your restaurant is approved." },
  suspended: { label: "Suspended", body: "Your public page is offline. Contact Mooko support." },
  archived: { label: "Archived", body: "This restaurant is archived." },
}

const SOFT_CARD = "rounded-2xl bg-white shadow-[0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-black/[0.05]"

async function Overview() {
  const access = await getRestaurantAccess()
  if (access.kind === "no-restaurant") {
    return (
      <>
        <PageHeader title="Welcome to Mooko" />
        <NoRestaurantState isAdmin={access.ctx.isAdmin} />
      </>
    )
  }
  if (access.kind === "forbidden") {
    // Staff have no overview: their home is the availability board.
    if (access.ctx.active?.role === "staff") redirect("/dashboard/menu")
    return <ForbiddenState />
  }

  const restaurantId = access.active.restaurant.id
  const [restaurant, menu, branches, feedback, latest] = await Promise.all([
    getRestaurant(restaurantId),
    getMenuForDashboard(restaurantId),
    getBranches(restaurantId),
    getFeedbackSummary(restaurantId),
    getFeedbackPage(restaurantId, { status: "all", rating: "all", sort: "newest", page: 1, q: "" }),
  ])
  if (!restaurant) return <ForbiddenState />
  const week = await getAnalytics(restaurant.id, resolveRange({ range: "7" }, restaurant.timezone))
  const menuItems = menu.categories.reduce((sum, c) => sum + c.items.length, 0)
  const recent = latest.entries.slice(0, 3)

  const steps = [
    { done: Boolean(restaurant.logo_url), label: "Upload your logo", href: "/dashboard/profile" },
    { done: Boolean(restaurant.cover_url), label: "Add a cover photo", href: "/dashboard/profile" },
    { done: Boolean(restaurant.description), label: "Write a short description", href: "/dashboard/profile" },
    { done: Boolean(restaurant.phone || restaurant.email), label: "Add contact details", href: "/dashboard/profile" },
    { done: Boolean(restaurant.address), label: "Add your address", href: "/dashboard/profile" },
    { done: hasAnyHours(parseOpeningHours(restaurant.opening_hours)), label: "Set opening hours", href: "/dashboard/profile" },
    { done: menuItems > 0, label: "Build your menu", href: "/dashboard/menu" },
    { done: Boolean(restaurant.google_review_url), label: "Add your Google review link", href: "/dashboard/profile" },
    { done: restaurant.is_published, label: "Publish your profile", href: "/dashboard/profile" },
  ]
  const completed = steps.filter((s) => s.done).length
  const setupDone = completed === steps.length
  const live = restaurant.status === "active" && restaurant.is_published
  const status = STATUS[restaurant.status]

  const quickActions = [
    { href: "/dashboard/menu", label: "Edit menu", icon: UtensilsIcon },
    { href: "/dashboard/qr", label: "QR codes", icon: QrCodeIcon },
    { href: "/dashboard/feedback", label: "Feedback", icon: MessageSquareHeartIcon, count: feedback.unread },
    { href: "/dashboard/profile", label: "Edit profile", icon: StoreIcon },
  ]

  return (
    <div className="flex gap-8">
      <div className="min-w-0 flex-1 space-y-6">
        <PageHeader
          title={restaurant.name}
          description={live ? "Your public page is live." : status.body}
          actions={live ? <ViewPublicPage slug={restaurant.slug} /> : null}
        />

        <InstallCard />

        <nav aria-label="Quick actions" className="rise grid grid-cols-2 gap-3 sm:grid-cols-4 [--i:1]">
          {quickActions.map(({ href, label, icon: Icon, count }) => (
            <Link
              key={href}
              href={href}
              className={cn(SOFT_CARD, "pressable relative flex min-h-24 flex-col justify-between p-4 hover:bg-white/80")}
            >
              <Icon className="size-5" aria-hidden />
              <span className="text-sm font-semibold">{label}</span>
              {count ? (
                <span className="absolute top-3 right-3 min-w-6 rounded-full bg-brand-black px-1.5 text-center text-xs font-bold text-white tabular-nums">
                  {count > 99 ? "99+" : count}
                  <span className="sr-only"> new</span>
                </span>
              ) : null}
            </Link>
          ))}
        </nav>

        <section aria-labelledby="week-heading" className="rise [--i:2]">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 id="week-heading" className="text-lg font-semibold">
              Last 7 days
            </h2>
            <Link href="/dashboard/analytics" className="text-sm font-medium underline-offset-4 hover:underline">
              View analytics
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatTile label={METRICS.visitors.label} value={week.totals.visitors} definition={METRICS.visitors.definition} />
            <StatTile label={METRICS.scans.label} value={week.totals.scans} definition={METRICS.scans.definition} />
            <StatTile label={METRICS.menu_view.label} value={week.totals.menu_view} definition={METRICS.menu_view.definition} />
            <StatTile label={METRICS.feedback.label} value={week.totals.feedback} definition={METRICS.feedback.definition} />
          </div>
        </section>

        <div className="rise grid gap-4 md:grid-cols-2 [--i:3]">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between gap-3">
                <span>Latest feedback</span>
                {feedback.last30Average !== null ? (
                  <span className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground">
                    <StarIcon className="size-4 fill-amber-400 stroke-amber-500" aria-hidden />
                    {feedback.last30Average.toFixed(1)}
                    <span className="sr-only">average rating</span> · 30 days
                  </span>
                ) : null}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {recent.length ? (
                <ul className="divide-y">
                  {recent.map((f) => (
                    <li key={f.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="font-semibold tabular-nums">{f.overall}/5</span>
                        <span className="text-xs text-muted-foreground">
                          {new Date(f.createdAt).toLocaleDateString("en-PK", {
                            day: "numeric",
                            month: "short",
                            timeZone: restaurant.timezone,
                          })}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">
                        {f.message || "No comment, rating only."}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No feedback yet. It appears here as guests send it.</p>
              )}
              <Link
                href="/dashboard/feedback"
                className="mt-4 inline-flex min-h-11 items-center gap-1 text-sm font-semibold underline-offset-4 hover:underline"
              >
                Open inbox <ArrowRightIcon className="size-4" aria-hidden />
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>At a glance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <Row label="Account">
                <Badge variant={restaurant.status === "active" ? "default" : "outline"}>{status.label}</Badge>
              </Row>
              <Row label="Public page">
                <Badge variant={live ? "default" : "outline"}>{live ? "Live" : "Offline"}</Badge>
              </Row>
              <Row label="Menu items">
                <Link href="/dashboard/menu" className="font-semibold tabular-nums underline-offset-4 hover:underline">
                  {menuItems}
                </Link>
              </Row>
              <Row label="Branches">
                <Link href="/dashboard/branches" className="inline-flex items-center gap-1 font-semibold tabular-nums underline-offset-4 hover:underline">
                  <MapPinIcon className="size-3.5 text-muted-foreground" aria-hidden />
                  {branches.length}
                </Link>
              </Row>
              <Row label="Your role">
                <span className="font-medium capitalize">{access.active.role}</span>
              </Row>
              <div className="border-t pt-3">
                <p className="text-muted-foreground">Web address</p>
                <p className="mt-1 font-medium break-all">mooko.app/b/{restaurant.slug}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {setupDone ? null : (
          <Card className="rise [--i:4]">
            <CardHeader>
              <CardTitle className="flex items-center justify-between gap-3">
                <span>Set up your profile</span>
                <span className="text-sm font-medium text-muted-foreground">
                  {completed}/{steps.length}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div
                className="mb-5 h-2 overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={steps.length}
                aria-valuenow={completed}
                aria-label="Profile setup progress"
              >
                <div
                  className="h-full rounded-full bg-brand-lime-strong transition-[width] duration-700 ease-(--ease-ios)"
                  style={{ width: `${(completed / steps.length) * 100}%` }}
                />
              </div>
              <ul className="grid gap-1 sm:grid-cols-2">
                {steps.map((step) => (
                  <li key={step.label}>
                    <Link href={step.href} className="flex min-h-11 items-center gap-3 rounded-xl px-2 text-sm hover:bg-muted">
                      {step.done ? (
                        <CheckCircle2Icon className="size-5 shrink-0 text-success" aria-hidden />
                      ) : (
                        <CircleIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                      )}
                      <span className={step.done ? "text-muted-foreground line-through" : ""}>{step.label}</span>
                      <span className="sr-only">{step.done ? "(done)" : "(to do)"}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </div>

      <LivePreview slug={restaurant.slug} live={live} />
    </div>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-muted-foreground">{label}</span>
      {children}
    </div>
  )
}
