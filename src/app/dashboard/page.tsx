import Link from "next/link"
import { redirect } from "next/navigation"
import { Suspense } from "react"
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  CheckCircle2Icon,
  ChevronDownIcon,
  ChevronRightIcon,
  CircleIcon,
  MessageSquareHeartIcon,
  QrCodeIcon,
  StarIcon,
  StoreIcon,
  UtensilsIcon,
} from "lucide-react"
import { cn } from "cn"
import { AutoRefresh } from "@/components/dashboard/auto-refresh"
import { LivePreview } from "@/components/dashboard/live-preview"
import { ForbiddenState, NoRestaurantState, PageHeader } from "@/components/dashboard/page-states"
import { FeedbackBars } from "@/components/dashboard/feedback-bars"
import { HomeHero } from "@/components/dashboard/home-hero"
import { InstallCard } from "@/components/pwa/install-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { METRICS } from "@/features/analytics/metrics"
import { getAnalytics } from "@/features/analytics/queries"
import { resolveRange } from "@/features/analytics/range"
import { countActiveAccessPoints } from "@/features/access-points/queries"
import { getFeedbackSummary } from "@/features/feedback/queries"
import { getMenuForDashboard } from "@/features/menu/queries"
import { hasAnyHours, parseOpeningHours } from "@/features/public-page/hours"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { getRestaurant, type RestaurantStatus } from "@/features/restaurants/queries"
import { limitNoun, type LimitKind, type Usage } from "@/features/subscriptions/limits"
import { getBillingData, getPlanUsage, type BillingData } from "@/features/subscriptions/queries"
import { CopyLinkButton } from "@/components/dashboard/copy-link-button"
import { appUrl } from "@/config/env"
import { getEntitlement } from "@/lib/subscriptions/entitlement"
import { DashboardHomeSkeleton } from "@/components/dashboard/page-skeletons"

export default function DashboardOverviewPage() {
  return (
    <Suspense fallback={<DashboardHomeSkeleton />}>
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
  const isOwner = access.active.role === "owner"
  // The membership row carries the time zone, so analytics runs in the same batch as everything else.
  const [restaurant, menu, feedback, entitlement, billing, month, qrCodes, usage] = await Promise.all([
    getRestaurant(restaurantId),
    getMenuForDashboard(restaurantId),
    getFeedbackSummary(restaurantId),
    getEntitlement(restaurantId),
    // Billing rows are owner-only under RLS.
    isOwner ? getBillingData(restaurantId) : Promise.resolve(null),
    // One 30-day fetch: the hero uses its last 7 days, the feedback card all 30.
    getAnalytics(restaurantId, resolveRange({ range: "30" }, access.active.restaurant.timezone)),
    countActiveAccessPoints(restaurantId),
    getPlanUsage(restaurantId),
  ])
  if (!restaurant) return <ForbiddenState />
  const menuItems = menu.categories.reduce((sum, c) => sum + c.items.length, 0)

  const steps = [
    { done: Boolean(restaurant.logo_url), label: "Upload your logo", href: "/dashboard/profile" },
    { done: Boolean(restaurant.cover_url), label: "Add a cover photo", href: "/dashboard/profile" },
    { done: Boolean(restaurant.description), label: "Write a short description", href: "/dashboard/profile" },
    { done: Boolean(restaurant.phone || restaurant.email), label: "Add contact details", href: "/dashboard/profile" },
    { done: Boolean(restaurant.address), label: "Add your address", href: "/dashboard/profile" },
    {
      done: hasAnyHours(parseOpeningHours(restaurant.opening_hours)),
      label: "Set opening hours",
      href: "/dashboard/profile?tab=hours",
    },
    { done: menuItems > 0, label: "Build your menu", href: "/dashboard/menu" },
    { done: Boolean(restaurant.google_review_url), label: "Add your Google review link", href: "/dashboard/profile" },
    { done: restaurant.is_published, label: "Publish your profile", href: "/dashboard/profile" },
  ]
  const completed = steps.filter((s) => s.done).length
  const setupDone = completed === steps.length
  const nextStep = steps.find((s) => !s.done)
  const entitled = entitlement === "active"
  // Same rule guests hit: active, published AND an active trial/subscription.
  const live = restaurant.status === "active" && restaurant.is_published && entitled
  const status = STATUS[restaurant.status]
  const paused = restaurant.status === "active" && restaurant.is_published && !entitled
  const description = paused
    ? "Your trial or subscription has ended, so guests see a 'temporarily unavailable' page."
    : status.body

  // Visitors are counted per day, so summing daily rows equals the 7-day analytics total.
  const lastWeek = month.series.slice(-7)
  const stats = (["visitors", "scans", "menu_view", "feedback"] as const).map((key) => ({
    label: key === "feedback" ? "Feedback" : METRICS[key].label,
    value: lastWeek.reduce((sum, d) => sum + d[key], 0),
    definition: METRICS[key].definition,
  }))
  // One thing needs attention at a time on phones: a plan/payment banner first, else setup.
  const banner = billing ? planBanner(billing, entitled) : null

  const quickActions = [
    {
      href: "/dashboard/menu",
      label: "Edit menu",
      icon: UtensilsIcon,
      status: menuItems ? `${menuItems} ${menuItems === 1 ? "item" : "items"}` : "Add your first dish",
    },
    {
      href: "/dashboard/qr",
      label: "QR codes",
      icon: QrCodeIcon,
      status: qrCodes ? `${qrCodes} active` : "Create your first code",
    },
    {
      href: "/dashboard/feedback",
      label: "Feedback",
      icon: MessageSquareHeartIcon,
      count: feedback.unread,
      status: feedback.unread ? `${feedback.unread > 99 ? "99+" : feedback.unread} new` : "All caught up",
    },
    {
      href: "/dashboard/profile",
      label: "Edit profile",
      icon: StoreIcon,
      status: setupDone ? "Complete" : `${completed}/${steps.length} done`,
    },
  ]

  return (
    <div className="flex gap-8">
      <div className="min-w-0 flex-1 space-y-6 max-sm:space-y-4">
        <HomeHero
          name={restaurant.name}
          slug={restaurant.slug}
          logoUrl={restaurant.logo_url}
          address={restaurant.address}
          status={live ? "Live" : paused ? "Paused" : status.label}
          tone={live ? "live" : paused || restaurant.status === "suspended" ? "warn" : "off"}
          live={live}
          note={live ? undefined : description}
          stats={stats}
        />

        {banner}

        {/* Desktop keeps the setup card under a plan banner; phones show only the first of the two. */}
        {setupDone ? null : (
          <SetupCard
            steps={steps}
            completed={completed}
            nextStep={nextStep}
            className={cn("rise [--i:1]", banner && "max-lg:hidden")}
          />
        )}

        {/* Install prompt only when nothing else needs attention (it also lives in Settings and /install). */}
        {!banner && setupDone ? <InstallCard /> : null}

        <nav aria-label="Quick actions" className="rise grid grid-cols-2 gap-3 sm:grid-cols-4 [--i:1]">
          {/* Black badge with a lime icon, label, and a live status line. New feedback tints its tile. */}
          {quickActions.map(({ href, label, icon: Icon, count, status }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "pressable group flex min-h-32 flex-col justify-between gap-4 rounded-2xl border p-4 transition-colors max-sm:min-h-0 max-sm:flex-row max-sm:items-center max-sm:justify-start max-sm:gap-2.5 min-[370px]:max-sm:gap-3 max-sm:p-2.5 min-[370px]:max-sm:p-3",
                count ? "border-brand-lime bg-accent-tint hover:bg-accent-tint/70" : "bg-white hover:bg-muted/40",
              )}
            >
              <span className="flex items-start justify-between gap-2 max-sm:shrink-0">
                <span
                  aria-hidden
                  className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-black text-brand-lime max-sm:size-9 min-[370px]:max-sm:size-10"
                >
                  <Icon className="size-5" />
                </span>
                {count ? (
                  // The status line says "N new"; the badge is visual only.
                  <span
                    aria-hidden
                    className="h-6 min-w-7 rounded-full bg-brand-black px-2 text-center text-xs leading-6 font-bold text-white tabular-nums"
                  >
                    {count > 99 ? "99+" : count}
                  </span>
                ) : (
                  <ArrowUpRightIcon
                    aria-hidden
                    className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none max-sm:hidden"
                  />
                )}
              </span>
              <span className="min-w-0">
                <span className="block text-base leading-tight font-semibold break-words lg:text-sm max-sm:text-sm min-[370px]:max-sm:text-[15px]">
                  {label}
                </span>
                <span className="mt-1 block text-sm leading-snug text-muted-foreground tabular-nums lg:text-xs max-sm:mt-0.5 max-sm:text-xs min-[370px]:max-sm:text-[13px]">
                  {status}
                </span>
              </span>
            </Link>
          ))}
        </nav>

        <div className="rise grid grid-cols-1 gap-4 md:grid-cols-2 [--i:3]">
          <Card>
            <CardHeader>
              <CardTitle>Feedback</CardTitle>
            </CardHeader>
            <CardContent>
              {/* The 30-day average leads; the count is said once, here. */}
              {feedback.last30Average !== null ? (
                <div className="mb-4 flex items-end gap-3">
                  <p className="font-heading text-4xl leading-none font-bold tabular-nums">
                    {feedback.last30Average.toFixed(1)}
                    <span className="sr-only"> out of 5 on average</span>
                  </p>
                  <div className="pb-0.5">
                    <Stars value={Math.round(feedback.last30Average)} className="size-4" />
                    <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                      from {feedback.last30Count} {feedback.last30Count === 1 ? "rating" : "ratings"} · last 30 days
                    </p>
                  </div>
                </div>
              ) : null}
              <FeedbackBars days={month.series.map((d) => ({ day: d.day, count: d.feedback }))} />
              {feedback.last30Average === null ? (
                <p className="text-sm text-muted-foreground">No feedback in the last 30 days. It appears here as guests send it.</p>
              ) : null}
              {/* Individual comments live in the inbox; the card stays a summary. */}
              <Button asChild className="mt-4 h-12 w-full lg:h-11">
                <Link href="/dashboard/feedback">
                  Open inbox
                  {feedback.unread ? (
                    <span className="rounded-full bg-brand-lime px-2 text-xs leading-5 font-bold text-brand-black tabular-nums">
                      {feedback.unread > 99 ? "99+" : feedback.unread} new
                    </span>
                  ) : null}
                  <ArrowRightIcon className="size-4" aria-hidden />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Plan &amp; usage</CardTitle>
            </CardHeader>
            {/* Phones: rows split by hairlines, each 44px; a linked row is one link with a chevron. */}
            <CardContent className="space-y-4 text-sm">
              {restaurant.status !== "active" ? (
                <Row label="Account">
                  <Badge variant="outline">{status.label}</Badge>
                </Row>
              ) : null}
              {billing ? (
                <LinkRow label="Plan" href="/dashboard/settings/billing" valueClassName="font-medium">
                  {planLabel(billing)}
                  {planDate(billing) ? (
                    <span className="font-normal text-muted-foreground">· {planDate(billing)}</span>
                  ) : null}
                </LinkRow>
              ) : null}
              {usage ? (
                <div className="space-y-3">
                  <UsageMeter label="Menu items" kind="menu_items" usage={usage.menu_items} href="/dashboard/menu" />
                  <UsageMeter label="Branches" kind="branches" usage={usage.branches} href="/dashboard/branches" />
                  <UsageMeter label="QR / NFC codes" kind="access_points" usage={usage.access_points} href="/dashboard/qr" />
                </div>
              ) : null}
              <div className="border-t pt-3">
                <p className="text-muted-foreground">Web address</p>
                <div className="mt-1 flex items-center gap-1">
                  <p className="min-w-0 flex-1 truncate font-medium">mooko.app/b/{restaurant.slug}</p>
                  <CopyLinkButton url={`${appUrl}/b/${restaurant.slug}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <LivePreview slug={restaurant.slug} live={live} version={restaurant.updated_at} />
      <AutoRefresh />
    </div>
  )
}

const DAY_MS = 86_400_000
const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Karachi" })

function planLabel(data: BillingData) {
  const s = data.subscription
  if (!s || !["trialing", "active", "past_due"].includes(s.status)) return "No active plan"
  if (s.status === "trialing") return "Free trial"
  return s.planName ?? "Active"
}

const TRIAL_WARN_DAYS = 3

/**
 * Owner-only: where the subscription stands and the one thing to do about it, or null when
 * there is nothing to say (a plain function so the page can tell, to show one card at a time).
 */
function planBanner(data: BillingData, entitled: boolean): React.ReactNode {
  const s = data.subscription
  const pending = data.payments.some((p) => p.status === "pending" || p.status === "under_review")
  const now = data.now

  if (pending) {
    return (
      <BannerShell
        tone="info"
        title="Your payment is being reviewed"
        body="We'll activate your plan as soon as it's verified."
        cta={{ href: "/dashboard/settings/billing", label: "View billing" }}
      />
    )
  }
  if (!entitled) {
    return (
      <BannerShell
        tone="danger"
        title="Your page is offline"
        body={
          s?.status === "suspended"
            ? "Your subscription is suspended, so guests see a 'temporarily unavailable' page. Submit a payment or contact us to reactivate."
            : "Your trial or subscription has ended. Choose a plan to bring your QR codes and page back."
        }
        cta={{ href: "/dashboard/settings/billing", label: "Choose a plan" }}
      />
    )
  }
  // Overdue but inside the 7-day grace: still live, say until when.
  if (
    (s?.status === "past_due" || s?.status === "active") &&
    s.currentPeriodEnd &&
    new Date(s.currentPeriodEnd).getTime() <= now
  ) {
    const graceEnd = new Date(new Date(s.currentPeriodEnd).getTime() + 7 * DAY_MS).toISOString()
    return (
      <BannerShell
        tone="danger"
        title="Your payment is overdue"
        body={`Your page stays online until ${shortDate(graceEnd)}. Pay now to avoid any interruption.`}
        cta={{ href: "/dashboard/settings/billing", label: "Pay now" }}
      />
    )
  }
  if (s?.status === "trialing" && s.trialEndsAt && s.trialStartedAt) {
    const end = new Date(s.trialEndsAt).getTime()
    const start = new Date(s.trialStartedAt).getTime()
    const daysLeft = Math.max(0, Math.ceil((end - now) / DAY_MS))
    const used = Math.min(1, Math.max(0, (now - start) / Math.max(1, end - start)))
    // Quiet for most of the trial; only shown in the last 3 days.
    if (daysLeft > TRIAL_WARN_DAYS) return null
    return (
      <div className="rise flex flex-col gap-4 rounded-2xl bg-brand-black p-5 text-white sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <p className="text-sm text-white/70">Free trial ending soon</p>
          <p className="font-heading text-xl font-bold">
            {daysLeft} {daysLeft === 1 ? "day" : "days"} left
            <span className="ml-2 text-sm font-medium text-white/60">ends {shortDate(s.trialEndsAt)}</span>
          </p>
          <div
            className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15"
            role="progressbar"
            aria-label="Trial used"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(used * 100)}
          >
            <div className="h-full rounded-full bg-brand-lime" style={{ width: `${used * 100}%` }} />
          </div>
        </div>
        <Link
          href="/dashboard/settings/billing"
          className="pressable inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-brand-lime px-5 text-sm font-semibold text-brand-black"
        >
          Choose a plan <ArrowRightIcon className="size-4" aria-hidden />
        </Link>
      </div>
    )
  }
  // Paid: only worth a banner when renewal is close.
  if (s?.currentPeriodEnd) {
    const daysLeft = Math.ceil((new Date(s.currentPeriodEnd).getTime() - now) / DAY_MS)
    if (daysLeft <= 7) {
      return (
        <BannerShell
          tone="info"
          title={`${s.planName ?? "Your plan"} renews in ${daysLeft} ${daysLeft === 1 ? "day" : "days"}`}
          body={`Paid through ${shortDate(s.currentPeriodEnd)}. Submit your next payment to stay online.`}
          cta={{ href: "/dashboard/settings/billing", label: "Pay now" }}
        />
      )
    }
  }
  return null
}

function BannerShell({
  tone,
  title,
  body,
  cta,
}: {
  tone: "info" | "danger"
  title: string
  body: string
  cta: { href: string; label: string }
}) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn(
        "rise flex flex-col gap-3 rounded-2xl p-5 ring-1 sm:flex-row sm:items-center",
        tone === "danger" ? "bg-red-50 text-red-950 ring-red-200" : "bg-white ring-black/[0.06]",
      )}
    >
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{title}</p>
        <p className={cn("text-sm", tone === "danger" ? "text-red-900/80" : "text-muted-foreground")}>{body}</p>
      </div>
      <Link
        href={cta.href}
        className="pressable inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-brand-black px-5 text-sm font-semibold text-white"
      >
        {cta.label} <ArrowRightIcon className="size-4" aria-hidden />
      </Link>
    </div>
  )
}

type Step = { done: boolean; label: string; href: string }

/** Profile checklist with the next step called out as the obvious action. */
function SetupCard({
  steps,
  completed,
  nextStep,
  className,
}: {
  steps: Step[]
  completed: number
  nextStep?: Step
  className?: string
}) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-3">
          <span>Set up your profile</span>
          <span className="text-sm font-medium text-muted-foreground tabular-nums">
            {completed}/{steps.length} done
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div
          className="mb-4 h-2 overflow-hidden rounded-full bg-muted"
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
        {nextStep ? (
          <Link
            href={nextStep.href}
            className="pressable mb-4 flex min-h-14 items-center justify-between gap-3 rounded-xl bg-brand-lime px-4 text-sm font-semibold text-brand-black"
          >
            <span>
              <span className="block text-xs font-medium text-brand-black/70">Next step</span>
              {nextStep.label}
            </span>
            <ArrowRightIcon className="size-4 shrink-0" aria-hidden />
          </Link>
        ) : null}
        <StepList steps={steps.filter((s) => !s.done)} />
        {completed > 0 ? (
          <details className="group mt-1">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl px-2 text-sm text-muted-foreground hover:bg-muted [&::-webkit-details-marker]:hidden">
              <CheckCircle2Icon className="size-5 shrink-0 text-success" aria-hidden />
              {completed} done
              <ChevronDownIcon className="size-4 transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <StepList steps={steps.filter((s) => s.done)} />
          </details>
        ) : null}
      </CardContent>
    </Card>
  )
}

function StepList({ steps }: { steps: Step[] }) {
  if (!steps.length) return null
  return (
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
  )
}

function Row({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center justify-between gap-2 max-sm:min-h-11", className)}>
      <span className="text-muted-foreground">{label}</span>
      {children}
    </div>
  )
}

function Stars({ value, className, label }: { value: number; className: string; label?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" role={label ? "img" : undefined} aria-label={label} aria-hidden={!label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <StarIcon
          key={n}
          aria-hidden
          className={cn(className, n <= value ? "fill-amber-400 stroke-amber-500" : "fill-muted stroke-black/15")}
        />
      ))}
    </span>
  )
}

/** "106 of 150" with a bar; unlimited plans show the count only. Amber from 80%, red at the limit. */
function UsageMeter({ label, kind, usage, href }: { label: string; kind: LimitKind; usage: Usage; href: string }) {
  const { used, limit } = usage
  const share = limit ? Math.min(1, used / limit) : 0
  return (
    <Link href={href} className="group block rounded-lg max-sm:min-h-11 max-sm:py-1">
      <span className="flex items-center justify-between gap-2">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold tabular-nums sm:group-hover:underline sm:underline-offset-4">
          {used}
          {limit !== null ? <span className="font-normal text-muted-foreground"> of {limit}</span> : null}
          <span className="sr-only"> {limitNoun(kind, used)}{limit === null ? ", no limit" : ""}</span>
        </span>
      </span>
      {limit !== null ? (
        <span
          role="progressbar"
          aria-label={`${label} used`}
          aria-valuemin={0}
          aria-valuemax={limit}
          aria-valuenow={used}
          className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-muted"
        >
          <span
            className={cn(
              "block h-full rounded-full",
              share >= 1 ? "bg-destructive" : share >= 0.8 ? "bg-warning" : "bg-brand-black",
            )}
            style={{ width: `${Math.max(share * 100, used ? 2 : 0)}%` }}
          />
        </span>
      ) : null}
    </Link>
  )
}

/** "ends 20 Dec" for a trial, "renews 12 Jan" for a paid plan, else nothing. */
function planDate(data: BillingData): string | null {
  const s = data.subscription
  if (s?.status === "trialing" && s.trialEndsAt) return `ends ${shortDate(s.trialEndsAt)}`
  if ((s?.status === "active" || s?.status === "past_due") && s.currentPeriodEnd) return `renews ${shortDate(s.currentPeriodEnd)}`
  return null
}

/** A row that is one link (whole row tappable on phones, with a chevron); desktop underlines the value. */
function LinkRow({
  label,
  href,
  valueClassName,
  className,
  children,
}: {
  label: string
  href: string
  valueClassName: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group flex items-center justify-between gap-2 max-sm:min-h-11 max-sm:active:bg-muted/50",
        className,
      )}
    >
      <span className="text-muted-foreground">{label}</span>
      <span
        className={cn(valueClassName, "inline-flex items-center gap-1 sm:group-hover:underline sm:underline-offset-4")}
      >
        {children}
        <ChevronRightIcon className="size-4 text-muted-foreground sm:hidden" aria-hidden />
      </span>
    </Link>
  )
}
