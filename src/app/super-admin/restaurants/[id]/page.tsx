import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import {
  ArrowLeftIcon,
  CheckIcon,
  ExternalLinkIcon,
  GlobeIcon,
  MailIcon,
  MapPinIcon,
  MessageSquareHeartIcon,
  PhoneIcon,
  QrCodeIcon,
  ScanLineIcon,
  StoreIcon,
  UtensilsIcon,
  XIcon,
} from "lucide-react"
import { z } from "zod"
import { cn } from "cn"
import { PAGE_TITLE } from "@/components/dashboard/page-states"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { StatTile } from "@/features/analytics/components/stat-tile"
import { AuditTable } from "@/features/super-admin/components/audit-table"
import {
  AddOwnerForm,
  EndSubscriptionButton,
  ExtendTrialForm,
  SubscriptionControl,
} from "@/features/super-admin/components/restaurant-admin-panels"
import { StatusActions } from "@/features/super-admin/components/status-actions"
import { getAdminGate } from "@/features/super-admin/guard"
import { getRestaurantDetailForAdmin } from "@/features/super-admin/queries"
import { AdminRestaurantSkeleton } from "@/components/dashboard/page-skeletons"

export const metadata: Metadata = { title: "Restaurant" }

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" })

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "team", label: "Team" },
  { key: "plan", label: "Plan" },
  { key: "activity", label: "Activity" },
] as const
type Tab = (typeof TABS)[number]["key"]
const tabSchema = z.enum(["overview", "team", "plan", "activity"]).catch("overview")

export default function RestaurantAdminDetail({ params, searchParams }: PageProps<"/super-admin/restaurants/[id]">) {
  return (
    <Suspense fallback={<AdminRestaurantSkeleton />}>
      <Detail params={params} searchParams={searchParams} />
    </Suspense>
  )
}

async function Detail({ params, searchParams }: Pick<PageProps<"/super-admin/restaurants/[id]">, "params" | "searchParams">) {
  const gate = await getAdminGate()
  if (gate.kind !== "ok") return null
  const { id } = await params
  if (!z.uuid().safeParse(id).success) notFound()
  const d = await getRestaurantDetailForAdmin(id)
  if (!d) notFound()
  const r = d.restaurant
  // Latest non-cancelled row = the one entitlement and limits use (expired/suspended included).
  const current = d.subscriptions.find((s) => s.status !== "cancelled")
  const renewsAt = current ? (current.status === "trialing" ? current.trial_ends_at : current.current_period_end) : null
  const tab: Tab = tabSchema.parse((await searchParams).tab)

  const initials =
    r.name
      .split(/\s+/)
      .slice(0, 2)
      .map((w: string) => w[0]?.toUpperCase() ?? "")
      .join("") || "R"
  const owners = d.team.filter((m) => m.role === "owner" && m.status === "active")
  const live = r.status === "active" && r.is_published
  const checklist = [
    { label: "Published", done: Boolean(r.is_published) },
    { label: "Logo added", done: Boolean(r.logo_url) },
    { label: "Menu has items", done: d.counts.menuItems > 0 },
    { label: "QR or NFC code created", done: d.counts.accessPoints > 0 },
    { label: "Phone or email on file", done: Boolean(r.phone || r.email) },
    { label: "Scanned in the last 30 days", done: d.counts.scans30 > 0 },
  ]
  const doneCount = checklist.filter((c) => c.done).length
  const statusTone: Record<string, string> = {
    active: "bg-brand-lime text-brand-black",
    pending: "bg-amber-100 text-amber-900",
    suspended: "bg-red-100 text-red-800",
    rejected: "bg-red-100 text-red-800",
  }

  return (
    <>
      <Link
        href="/super-admin/restaurants"
        className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" aria-hidden /> All restaurants
      </Link>

      {/* Identity header */}
      <section className="relative mb-6 overflow-hidden rounded-2xl bg-brand-black p-5 text-white sm:p-6">
        <span
          aria-hidden
          className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-brand-lime/20 blur-3xl"
        />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            {r.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element -- Cloudinary logo, tiny
              <img src={r.logo_url} alt="" className="size-16 shrink-0 rounded-2xl bg-white object-cover ring-2 ring-white/10" />
            ) : (
              <span
                aria-hidden
                className="grid size-16 shrink-0 place-items-center rounded-2xl bg-brand-lime font-heading text-xl font-extrabold text-brand-black"
              >
                {initials}
              </span>
            )}
            <div className="min-w-0">
              <h1 className={cn("break-words", PAGE_TITLE)}>{r.name}</h1>
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                <span className={cn("rounded-full px-2.5 py-1 font-semibold capitalize", statusTone[r.status] ?? "bg-white/10")}>
                  {r.status}
                </span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold",
                    r.is_published ? "bg-white/10 text-brand-lime" : "bg-white/10 text-white/60",
                  )}
                >
                  <span aria-hidden className={cn("size-1.5 rounded-full", r.is_published ? "bg-brand-lime" : "bg-white/40")} />
                  {r.is_published ? "Published" : "Not published"}
                </span>
                {current ? (
                  <span className="rounded-full bg-white/10 px-2.5 py-1 font-semibold">
                    {current.plan?.name ?? "Plan"} · {current.status.replace("_", " ")}
                  </span>
                ) : (
                  <span className="rounded-full bg-red-500/20 px-2.5 py-1 font-semibold text-red-200">No plan</span>
                )}
                {r.category?.name ? <span className="rounded-full bg-white/10 px-2.5 py-1">{r.category.name}</span> : null}
              </div>
              <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/60">
                <span className="font-mono text-white/80">/b/{r.slug}</span>
                <span>Created {dateFmt.format(new Date(r.created_at))}</span>
                {owners[0]?.profile?.email ? <span className="break-all">Owner {owners[0].profile.email}</span> : null}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 [&_button]:h-11">
            {live ? (
              <Button asChild variant="ghost" className="h-11 bg-white/10 text-white hover:bg-white/20 hover:text-white">
                <Link href={`/b/${r.slug}`} target="_blank" rel="noopener">
                  Public page <ExternalLinkIcon aria-hidden />
                </Link>
              </Button>
            ) : null}
            <StatusActions
              restaurantId={r.id}
              name={r.name}
              status={r.status}
              className="bg-white/10 text-white ring-1 ring-white/15 hover:bg-white/20 hover:text-white"
            />
          </div>
        </div>
      </section>

      <nav aria-label="Restaurant sections" className="no-scrollbar -mx-1 mb-6 flex gap-1 overflow-x-auto px-1">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={t.key === "overview" ? `/super-admin/restaurants/${r.id}` : `/super-admin/restaurants/${r.id}?tab=${t.key}`}
            aria-current={tab === t.key ? "page" : undefined}
            className={cn(
              "pressable inline-flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm font-semibold",
              tab === t.key
                ? "bg-brand-black text-white"
                : "bg-white text-muted-foreground border hover:text-foreground",
            )}
          >
            {t.label}
            {t.key === "team" ? <span className="ml-1.5 opacity-70">{d.team.length}</span> : null}
          </Link>
        ))}
      </nav>

      {tab === "overview" ? (
        <>
          <section aria-label="Usage" className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatTile
              icon={UtensilsIcon}
              label="Menu items"
              value={d.counts.menuItems}
              definition="Items on the restaurant's menu (including hidden)."
            />
            <StatTile
              icon={QrCodeIcon}
              label="QR & NFC codes"
              value={d.counts.accessPoints}
              definition="Codes and tags created."
            />
            <StatTile
              icon={ScanLineIcon}
              label="Scans (30 days)"
              value={d.counts.scans30}
              definition="QR/NFC scans in the last 30 days."
            />
            <StatTile
              icon={MessageSquareHeartIcon}
              label="Feedback (30 days)"
              value={d.counts.feedback30}
              definition="Private feedback in the last 30 days."
            />
          </section>

          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle className="flex items-center justify-between gap-2">
                  Setup health
                  <span className="text-sm font-semibold text-muted-foreground tabular-nums">
                    {doneCount}/{checklist.length}
                  </span>
                </CardTitle>
                <CardDescription>What this restaurant has in place. Useful before a support call.</CardDescription>
              </CardHeader>
              <CardContent>
                <span aria-hidden className="mb-4 block h-2 overflow-hidden rounded-full bg-muted">
                  <span
                    className="block h-full rounded-full bg-brand-lime-strong"
                    style={{ width: `${Math.round((doneCount / checklist.length) * 100)}%` }}
                  />
                </span>
                <ul className="space-y-2 text-sm">
                  {checklist.map((c) => (
                    <li key={c.label} className="flex items-center gap-2.5">
                      {c.done ? (
                        <span className="grid size-5 place-items-center rounded-full bg-brand-lime">
                          <CheckIcon className="size-3" aria-hidden />
                        </span>
                      ) : (
                        <span className="grid size-5 place-items-center rounded-full bg-muted">
                          <XIcon className="size-3 text-muted-foreground" aria-hidden />
                        </span>
                      )}
                      <span className={c.done ? "" : "text-muted-foreground"}>
                        {c.label}
                        <span className="sr-only">{c.done ? ": done" : ": not yet"}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Contact</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3 text-sm">
                  {[
                    { icon: PhoneIcon, label: "Phone", value: r.phone, href: r.phone ? `tel:${r.phone}` : null },
                    { icon: MailIcon, label: "Email", value: r.email, href: r.email ? `mailto:${r.email}` : null },
                    {
                      icon: MapPinIcon,
                      label: "Address",
                      value: [r.address, r.city].filter(Boolean).join(", ") || null,
                      href: null,
                    },
                    { icon: GlobeIcon, label: "Time zone", value: r.timezone, href: null },
                  ].map((row) => (
                    <li key={row.label} className="flex items-start gap-3">
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted">
                        <row.icon className="size-4" aria-hidden />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs text-muted-foreground">{row.label}</span>
                        {row.value && row.href ? (
                          <a href={row.href} className="font-medium break-all underline-offset-2 hover:underline">
                            {row.value}
                          </a>
                        ) : (
                          <span className={cn("block break-words", row.value ? "font-medium" : "text-muted-foreground")}>
                            {row.value ?? "Not added"}
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between gap-2">
                  Branches
                  <span className="text-sm font-semibold text-muted-foreground tabular-nums">{d.branches.length}</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm">
                  {d.branches.map((b) => (
                    <li key={b.id} className="flex items-center gap-3 rounded-xl bg-muted/50 px-3 py-2.5">
                      <StoreIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{b.name}</span>
                        {b.city ? <span className="block text-xs text-muted-foreground">{b.city}</span> : null}
                      </span>
                      {b.is_default ? (
                        <span className="rounded-full bg-brand-black px-2 py-0.5 text-xs font-semibold text-brand-lime">
                          Main
                        </span>
                      ) : null}
                      {!b.is_active ? (
                        <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-muted-foreground ring-1 ring-black/10">
                          Inactive
                        </span>
                      ) : null}
                    </li>
                  ))}
                  {d.branches.length === 0 ? <li className="text-muted-foreground">No branches.</li> : null}
                </ul>
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}
      {tab === "team" ? (
        <div className="max-w-2xl">
          <Card>
            <CardHeader>
              <CardTitle>Team</CardTitle>
              <CardDescription>Add an owner if the restaurant has lost access.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="divide-y text-sm">
                {d.team.map((m) => (
                  <li key={m.id} className="flex items-center justify-between gap-3 py-2">
                    <span className="min-w-0 break-all">
                      {m.profile?.full_name ? `${m.profile.full_name} · ` : ""}
                      {m.profile?.email ?? "unknown"}
                    </span>
                    <span className="shrink-0 text-muted-foreground capitalize">
                      {m.role} · {m.status}
                    </span>
                  </li>
                ))}
                {d.team.length === 0 ? <li className="py-2 text-muted-foreground">No team members.</li> : null}
              </ul>
              <AddOwnerForm restaurantId={r.id} />
            </CardContent>
          </Card>
        </div>
      ) : null}

      {tab === "plan" ? (
        <div className="max-w-2xl space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Plan</CardTitle>
              <CardDescription>
                {current
                  ? `Current: ${current.plan?.name ?? "unknown"} (${current.status.replace("_", " ")})${renewsAt ? ` · ${current.status === "trialing" ? "trial ends" : current.status === "past_due" ? "was due" : "renews"} ${dateFmt.format(new Date(renewsAt))}` : ""}`
                  : "No plan assigned."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {current ? (
                <div className="flex items-center justify-between rounded-lg border p-3 text-sm">
                  <span>
                    {current.plan?.name} · since {dateFmt.format(new Date(current.starts_at))}
                    {current.notes ? <span className="block text-muted-foreground">{current.notes}</span> : null}
                  </span>
                  <EndSubscriptionButton restaurantId={r.id} subscriptionId={current.id} />
                </div>
              ) : null}
              <SubscriptionControl
                restaurantId={r.id}
                plans={d.plans}
                current={
                  current
                    ? {
                        planId: current.plan?.id ?? null,
                        status: current.status,
                        renewsOn: renewsAt ? ymdKarachi(renewsAt) : null,
                        customLimits: (current.custom_limits ?? null) as Record<string, number | null> | null,
                      }
                    : null
                }
              />
              {current?.status === "trialing" ? (
                <div className="border-t pt-4">
                  <p className="mb-2 text-sm font-semibold">Extend trial</p>
                  <ExtendTrialForm restaurantId={r.id} />
                </div>
              ) : null}
              <p className="text-xs text-muted-foreground">
                Billing is manual in V1. Limits are enforced on new items only; nothing existing is ever hidden. Past due keeps
                the page live for 7 days after the due date.
              </p>
            </CardContent>
          </Card>
          {d.subscriptions.length > 1 ? (
            <Card>
              <CardHeader>
                <CardTitle>History</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="divide-y text-sm">
                  {d.subscriptions.map((s) => (
                    <li key={s.id} className="flex items-center justify-between gap-3 py-2">
                      <span>{s.plan?.name ?? "Unknown plan"}</span>
                      <span className="text-muted-foreground">
                        <span className="capitalize">{s.status.replace("_", " ")}</span> · {dateFmt.format(new Date(s.starts_at))}
                        {s.ends_at ? ` – ${dateFmt.format(new Date(s.ends_at))}` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}
        </div>
      ) : null}

      {tab === "activity" ? (
        <section aria-labelledby="activity-heading">
          <h2 id="activity-heading" className="mb-3 text-lg font-semibold">
            Recent activity
          </h2>
          <AuditTable rows={d.audit} showRestaurant={false} />
          <Link
            href={`/super-admin/audit-logs?restaurant=${r.id}`}
            className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold underline-offset-4 hover:underline"
          >
            Full audit log for {r.name}
          </Link>
        </section>
      ) : null}
    </>
  )
}

/** yyyy-mm-dd in Pakistan time, for date inputs. */
function ymdKarachi(iso: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date(iso))
}
