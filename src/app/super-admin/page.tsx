import Link from "next/link"
import { Suspense } from "react"
import type { ReactNode } from "react"
import {
  ArrowRightIcon,
  CalendarClockIcon,
  CircleCheckIcon,
  CircleOffIcon,
  EyeOffIcon,
  PlusIcon,
  ReceiptIcon,
  type LucideIcon,
} from "lucide-react"
import { z } from "zod"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { StatTile } from "@/features/analytics/components/stat-tile"
import { PRESETS, type Preset } from "@/features/analytics/range"
import { AuditTable } from "@/features/super-admin/components/audit-table"
import { AdminSectionHeader } from "@/features/super-admin/components/section-header"
import { PlatformActivity } from "@/features/super-admin/components/platform-activity"
import { getAdminGate } from "@/features/super-admin/guard"
import { getPlatformOverview } from "@/features/super-admin/queries"
import { AdminOverviewSkeleton } from "@/components/dashboard/page-skeletons"

export default function SuperAdminHome({ searchParams }: PageProps<"/super-admin">) {
  return (
    <Suspense fallback={<AdminOverviewSkeleton />}>
      <Overview searchParams={searchParams} />
    </Suspense>
  )
}

const rangeSchema = z.coerce
  .number()
  .refine((n): n is Preset => (PRESETS as readonly number[]).includes(n))
  .catch(30)

function ActivitySkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading guest activity">
      <Skeleton className="h-11 w-full rounded-xl sm:w-72" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-32 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    </div>
  )
}

const pkr = (rupees: number) => `PKR ${rupees.toLocaleString("en-PK")}`

function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mt-10 mb-3 flex items-baseline justify-between gap-3">
      <h2 className="text-lg font-semibold">{children}</h2>
      {action}
    </div>
  )
}

/** Something the admin can act on: count, plain-language meaning, link to the work. */
function ActionCard({
  icon: Icon,
  count,
  label,
  hint,
  href,
  cta,
}: {
  icon: LucideIcon
  count: number
  label: string
  hint: string
  href: string
  cta: string
}) {
  const urgent = count > 0
  return (
    <Link
      href={href}
      className={cn(
        "group flex flex-col justify-between gap-4 rounded-2xl p-5 ring-1 transition-shadow hover:ring-black/20",
        urgent ? "bg-brand-lime ring-black/10" : "bg-card ring-black/[0.06]",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={cn(
            "grid size-10 place-items-center rounded-xl",
            urgent ? "bg-brand-black text-brand-lime" : "bg-muted text-muted-foreground",
          )}
        >
          <Icon className="size-5" aria-hidden />
        </span>
        <span className="font-heading text-3xl font-bold tabular-nums">{count.toLocaleString("en-PK")}</span>
      </div>
      <div>
        <p className="font-semibold">{label}</p>
        <p className={cn("mt-0.5 text-sm", urgent ? "text-brand-black/70" : "text-muted-foreground")}>
          {urgent ? hint : "Nothing to do right now."}
        </p>
        <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold">
          {cta}
          <ArrowRightIcon className="size-4 transition-transform duration-300" aria-hidden />
        </span>
      </div>
    </Link>
  )
}

/** Six-month bar trend; the current month is highlighted. Text summary for screen readers. */
function RevenueTrend({ points }: { points: { label: string; rupees: number }[] }) {
  const max = Math.max(1, ...points.map((p) => p.rupees))
  const summary = points.map((p) => `${p.label} ${pkr(p.rupees)}`).join(", ")
  return (
    <figure className="w-full sm:w-64">
      <figcaption className="sr-only">Revenue by month: {summary}</figcaption>
      <div aria-hidden className="flex h-24 items-end gap-2">
        {points.map((p, i) => {
          const current = i === points.length - 1
          return (
            <div key={p.label + i} className="flex h-full flex-1 flex-col justify-end">
              <div
                title={`${p.label}: ${pkr(p.rupees)}`}
                style={{ height: `${Math.max(4, (p.rupees / max) * 100)}%` }}
                className={cn("w-full rounded-t-md", current ? "bg-brand-lime" : p.rupees > 0 ? "bg-white/35" : "bg-white/10")}
              />
            </div>
          )
        })}
      </div>
      <div aria-hidden className="mt-1.5 flex gap-2">
        {points.map((p, i) => (
          <span
            key={p.label + i}
            className={cn(
              "flex-1 text-center text-xs",
              i === points.length - 1 ? "font-semibold text-white" : "text-white/50",
            )}
          >
            {p.label}
          </span>
        ))}
      </div>
    </figure>
  )
}

/** New restaurants per month (self sign-up + admin-created), light card version of the revenue bars. */
function SignupTrend({ points }: { points: { label: string; count: number }[] }) {
  const max = Math.max(1, ...points.map((p) => p.count))
  const total = points.reduce((s, p) => s + p.count, 0)
  const current = points[points.length - 1]
  return (
    <Card className="mt-3 gap-0 py-5">
      <CardContent className="grid gap-5 px-5 sm:grid-cols-[1fr_auto] sm:items-end">
        <div>
          <p className="text-sm text-muted-foreground">New restaurants this month</p>
          <p className="mt-1 font-heading text-3xl font-bold tabular-nums">{(current?.count ?? 0).toLocaleString("en-PK")}</p>
          <p className="mt-2 text-sm text-muted-foreground">
            <span className="font-semibold text-foreground tabular-nums">{total.toLocaleString("en-PK")}</span> in the last 6
            months · sign-ups and admin-created
          </p>
        </div>
        <figure className="w-full sm:w-64">
          <figcaption className="sr-only">
            New restaurants by month: {points.map((p) => `${p.label} ${p.count}`).join(", ")}
          </figcaption>
          <div aria-hidden className="flex h-20 items-end gap-2">
            {points.map((p, i) => (
              <div key={p.label + i} className="flex h-full flex-1 flex-col justify-end">
                <div
                  title={`${p.label}: ${p.count}`}
                  style={{ height: `${Math.max(4, (p.count / max) * 100)}%` }}
                  className={cn(
                    "w-full rounded-t-md",
                    i === points.length - 1 ? "bg-brand-lime" : p.count > 0 ? "bg-brand-black/70" : "bg-muted",
                  )}
                />
              </div>
            ))}
          </div>
          <div aria-hidden className="mt-1.5 flex gap-2">
            {points.map((p, i) => (
              <span
                key={p.label + i}
                className={cn(
                  "flex-1 text-center text-xs",
                  i === points.length - 1 ? "font-semibold text-foreground" : "text-muted-foreground",
                )}
              >
                {p.label}
              </span>
            ))}
          </div>
        </figure>
      </CardContent>
    </Card>
  )
}

type MixSegment ={ key: string; label: string; value: number; className: string; hint: string }

/** Where every restaurant stands, as one stacked bar plus a legend with counts and shares. */
function SubscriptionMix({ segments, footer }: { segments: MixSegment[]; footer: ReactNode }) {
  const total = segments.reduce((s, x) => s + x.value, 0)
  const share = (v: number) => (total > 0 ? Math.round((v / total) * 100) : 0)
  return (
    <Card className="gap-0 py-5">
      <CardContent className="px-5">
        <div
          role="img"
          aria-label={segments.map((s) => `${s.label}: ${s.value}`).join(", ")}
          className="flex h-4 w-full gap-1 overflow-hidden rounded-full bg-muted"
        >
          {total > 0
            ? segments
                .filter((s) => s.value > 0)
                .map((s) => (
                  <span
                    key={s.key}
                    style={{ width: `${(s.value / total) * 100}%` }}
                    className={cn("h-full min-w-2 rounded-full", s.className)}
                  />
                ))
            : null}
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-4">
          {segments.map((s) => (
            <div key={s.key}>
              <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                <span aria-hidden className={cn("size-2.5 shrink-0 rounded-full", s.className)} />
                {s.label}
              </dt>
              <dd className="mt-1">
                <span className="font-heading text-2xl font-bold tabular-nums">{s.value.toLocaleString("en-PK")}</span>
                <span className="ml-1.5 text-sm text-muted-foreground tabular-nums">{share(s.value)}%</span>
                <span className="block text-xs text-muted-foreground">{s.hint}</span>
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t pt-4 text-sm text-muted-foreground">
          {footer}
        </div>
      </CardContent>
    </Card>
  )
}

async function Overview({ searchParams }: Pick<PageProps<"/super-admin">, "searchParams">) {
  const gate = await getAdminGate()
  if (gate.kind !== "ok") return null
  const [o, sp] = await Promise.all([getPlatformOverview(), searchParams])
  const preset = rangeSchema.parse(sp.range)
  const attention = [
    {
      icon: ReceiptIcon,
      count: o.paymentsPending,
      label: "Payments to review",
      hint: "Owners are waiting for you to verify a transfer.",
      href: "/super-admin/payments",
      cta: "Review payments",
    },
    {
      icon: CalendarClockIcon,
      count: o.trialsEndingSoon,
      label: "Trials ending in 7 days",
      hint: "Good moment to check in before their page goes offline.",
      href: "/super-admin/restaurants?plan=trial-ending",
      cta: "See these restaurants",
    },
    {
      icon: CircleOffIcon,
      count: o.noPlan,
      label: "Restaurants without a plan",
      hint: "Trial or subscription ended; their public links redirect home.",
      href: "/super-admin/restaurants?plan=none",
      cta: "See these restaurants",
    },
    {
      icon: EyeOffIcon,
      count: o.notLive,
      label: "Not live yet",
      hint: "Waiting for approval, or approved but the owner hasn't published.",
      href: "/super-admin/restaurants?plan=not-live",
      cta: "See these restaurants",
    },
  ].filter((card) => card.count > 0)

  return (
    <>
      <AdminSectionHeader
        section="overview"
        description="What needs attention across Mooko."
        actions={
          <Button asChild className="h-11">
            <Link href="/super-admin/restaurants/create">
              <PlusIcon aria-hidden /> New restaurant
            </Link>
          </Button>
        }
      />

      {/* Only what needs action; one line when nothing does (UX audit Step 15). */}
      {attention.length ? (
        <section aria-label="Needs attention" className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {attention.map((card) => (
            <ActionCard key={card.href} {...card} />
          ))}
        </section>
      ) : (
        <p role="status" className="flex min-h-14 items-center gap-3 rounded-2xl border bg-white px-4 text-sm font-medium">
          <CircleCheckIcon className="size-5 shrink-0 text-brand-lime-strong" aria-hidden />
          Nothing needs attention: no payments to review, trials ending, restaurants without a plan or waiting to go live.
        </p>
      )}

      <SectionTitle>Revenue</SectionTitle>
      <section aria-label="Revenue" className="grid gap-3 lg:grid-cols-3">
        <Card className="gap-0 bg-brand-black py-6 text-white lg:col-span-2">
          <CardContent className="grid gap-6 px-6 sm:grid-cols-[1fr_auto] sm:items-end">
            <div>
              <p className="text-sm text-white/70">Revenue this month</p>
              <p className="mt-1 font-heading text-4xl font-bold tabular-nums">{pkr(o.revenueMonth)}</p>
              <p className="mt-3 text-sm text-white/70">
                This year <span className="font-semibold text-white tabular-nums">{pkr(o.revenueYear)}</span>
              </p>
              <p className="mt-1 text-xs text-white/50">Approved payments only · Pakistan time</p>
            </div>
            <RevenueTrend points={o.revenueTrend} />
          </CardContent>
        </Card>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
          <StatTile
            label="Trial conversion"
            value={o.trialConversion}
            suffix="%"
            definition="Paying restaurants ÷ restaurants past their free trial (paying, past due or without a plan). Archived and free accounts are left out."
          />
          <StatTile
            label="Payments approved / rejected"
            value={`${o.paymentsApproved.toLocaleString("en-PK")} / ${o.paymentsRejected.toLocaleString("en-PK")}`}
            definition="Payment submissions decided, all time."
          />
        </div>
      </section>

      <SectionTitle
        action={
          <Link
            href="/super-admin/subscriptions"
            className="relative hit-target text-sm font-medium underline-offset-4 hover:underline"
          >
            All subscriptions
          </Link>
        }
      >
        Restaurants & plans
      </SectionTitle>
      <SubscriptionMix
        segments={[
          { key: "paid", label: "Paid", value: o.subActive, className: "bg-brand-black", hint: "Active subscription" },
          { key: "trial", label: "Free trial", value: o.trialing, className: "bg-brand-lime", hint: "On the 30-day trial" },
          {
            key: "due",
            label: "Past due",
            value: o.pastDue,
            className: "bg-brand-black/35",
            hint: "Live until the paid period ends",
          },
          {
            key: "none",
            label: "No plan",
            value: o.noPlan,
            className: "bg-[repeating-linear-gradient(135deg,#E8EAE5_0_4px,#fff_4px_8px)] ring-1 ring-inset ring-black/10",
            hint: "Public links redirect home",
          },
        ]}
        footer={
          <>
            <span className="font-semibold text-foreground">{o.total.toLocaleString("en-PK")} restaurants</span>
            <span>{o.active.toLocaleString("en-PK")} active</span>
            {o.pending > 0 ? <span>{o.pending.toLocaleString("en-PK")} pending</span> : null}
            <span>{o.suspended.toLocaleString("en-PK")} suspended</span>
            <span>{o.archived.toLocaleString("en-PK")} archived</span>
            <span>{o.branches.toLocaleString("en-PK")} active branches</span>
            <span>{o.teamMembers.toLocaleString("en-PK")} team members</span>
            <Link
              href="/super-admin/restaurants"
              className="relative hit-target ml-auto font-medium text-foreground underline-offset-4 hover:underline"
            >
              All restaurants
            </Link>
          </>
        }
      />
      <SignupTrend points={o.signupTrend} />

      <SectionTitle>Guest activity</SectionTitle>
      <Suspense key={preset} fallback={<ActivitySkeleton />}>
        <PlatformActivity preset={preset} />
      </Suspense>

      <Card className="mt-10">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent activity</CardTitle>
          <Link
            href="/super-admin/audit-logs"
            className="relative hit-target text-sm font-medium underline-offset-4 hover:underline"
          >
            Full audit log
          </Link>
        </CardHeader>
        <CardContent>
          <AuditTable rows={o.recent} />
        </CardContent>
      </Card>
    </>
  )
}
