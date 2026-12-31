import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import {
  ArrowLeftIcon,
  CheckIcon,
  ExternalLinkIcon,
  MailIcon,
  MapPinIcon,
  MessageCircleIcon,
  MessageSquareHeartIcon,
  PhoneIcon,
  ScanLineIcon,
  StoreIcon,
  UsersIcon,
  UtensilsIcon,
  XIcon,
} from "lucide-react"
import { z } from "zod"
import { cn } from "cn"
import { PAGE_TITLE } from "@/components/dashboard/page-states"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { StatTile } from "@/features/analytics/components/stat-tile"
import { getAnalytics } from "@/features/analytics/queries"
import { PRESETS, resolveRange, type Preset } from "@/features/analytics/range"
import { AuditTable } from "@/features/super-admin/components/audit-table"
import { AnalyticsTab } from "@/features/super-admin/components/restaurant-detail/analytics-tab"
import { BillingSection } from "@/features/super-admin/components/restaurant-detail/billing-section"
import { CodesTab } from "@/features/super-admin/components/restaurant-detail/codes-tab"
import { MenuTab } from "@/features/super-admin/components/restaurant-detail/menu-tab"
import { ProfileTab } from "@/features/super-admin/components/restaurant-detail/profile-tab"
import {
  AddOwnerForm,
  EndSubscriptionButton,
  ExtendTrialForm,
  SubscriptionControl,
} from "@/features/super-admin/components/restaurant-admin-panels"
import { StatusActions } from "@/features/super-admin/components/status-actions"
import { getAdminGate } from "@/features/super-admin/guard"
import { getAuditLog, getRestaurantDetailForAdmin, getRestaurantNameForAdmin } from "@/features/super-admin/queries"
import { AdminRestaurantSkeleton } from "@/components/dashboard/page-skeletons"
import { formatPhoneForDisplay } from "@/lib/phone"
import { cldUrl } from "@/lib/cloudinary-url"

/** The restaurant's name as the tab title (UX audit Step 15), after the admin gate. */
export async function generateMetadata({ params }: PageProps<"/super-admin/restaurants/[id]">): Promise<Metadata> {
  const gate = await getAdminGate()
  if (gate.kind !== "ok") return { title: "Restaurant" }
  const name = await getRestaurantNameForAdmin((await params).id)
  return { title: name ?? "Restaurant" }
}

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" })

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "analytics", label: "Analytics" },
  { key: "profile", label: "Profile" },
  { key: "menu", label: "Menu" },
  { key: "codes", label: "QR & NFC" },
  { key: "team", label: "Team" },
  { key: "plan", label: "Plan & payments" },
  { key: "activity", label: "Activity" },
] as const
type Tab = (typeof TABS)[number]["key"]
const tabSchema = z.enum(TABS.map((t) => t.key) as [Tab, ...Tab[]]).catch("overview")
const rangeSchema = z.coerce
  .number()
  .refine((n): n is Preset => (PRESETS as readonly number[]).includes(n))
  .catch(30)

export default function RestaurantAdminDetail({ params, searchParams }: PageProps<"/super-admin/restaurants/[id]">) {
  return (
    <Suspense fallback={<AdminRestaurantSkeleton />}>
      <Detail params={params} searchParams={searchParams} />
    </Suspense>
  )
}

function TabSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-40 rounded-2xl" />
      <Skeleton className="h-40 rounded-2xl" />
      <Skeleton className="h-64 rounded-2xl md:col-span-2" />
    </div>
  )
}

/** wa.me wants digits only, country code first (numbers are stored as E.164). */
const whatsappHref = (e164: string) => `https://wa.me/${e164.replace(/\D/g, "")}`

async function Detail({ params, searchParams }: Pick<PageProps<"/super-admin/restaurants/[id]">, "params" | "searchParams">) {
  const gate = await getAdminGate()
  if (gate.kind !== "ok") return null
  const { id } = await params
  if (!z.uuid().safeParse(id).success) notFound()
  const sp = await searchParams
  const d = await getRestaurantDetailForAdmin(id)
  if (!d) notFound()
  const r = d.restaurant
  // Latest non-cancelled row = the one entitlement and limits use (expired/suspended included).
  const current = d.subscriptions.find((s) => s.status !== "cancelled")
  const renewsAt = current ? (current.status === "trialing" ? current.trial_ends_at : current.current_period_end) : null
  const tab: Tab = tabSchema.parse(sp.tab)
  const basePath = `/super-admin/restaurants/${r.id}`

  const initials =
    r.name
      .split(/\s+/)
      .slice(0, 2)
      .map((w: string) => w[0]?.toUpperCase() ?? "")
      .join("") || "R"
  const owners = d.team.filter((m) => m.role === "owner" && m.status === "active")
  const ownerEmail = owners[0]?.profile?.email ?? null
  const live = r.status === "active" && r.is_published
  const statusTone: Record<string, string> = {
    active: "bg-brand-lime text-brand-black",
    pending: "bg-amber-100 text-amber-900",
    suspended: "bg-red-100 text-red-800",
    rejected: "bg-red-100 text-red-800",
  }
  const tabCount: Partial<Record<Tab, number>> = {
    menu: d.counts.menuItems,
    codes: d.counts.accessPoints,
    team: d.team.length,
  }
  const headerButton = "h-11 bg-white/10 text-white hover:bg-white/20 hover:text-white"

  return (
    <>
      <Link
        href="/super-admin/restaurants"
        className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" aria-hidden /> All restaurants
      </Link>

      {/* Identity header */}
      <section className="mb-6 rounded-2xl bg-brand-black p-5 text-white sm:p-6">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            {r.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element -- Cloudinary already resizes it.
              <img
                src={cldUrl(r.logo_url, { width: 128, height: 128 })}
                alt=""
                className="size-14 shrink-0 rounded-2xl bg-white object-cover ring-2 ring-white/10 sm:size-16"
              />
            ) : (
              <span
                aria-hidden
                className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand-lime font-heading text-xl font-extrabold text-brand-black sm:size-16"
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
                    {endPhrase(current.status, renewsAt, { trialing: "ends", past_due: "was due", other: "until" })}
                  </span>
                ) : (
                  <span className="rounded-full bg-red-500/20 px-2.5 py-1 font-semibold text-red-200">No plan</span>
                )}
                {r.category?.name ? <span className="rounded-full bg-white/10 px-2.5 py-1">{r.category.name}</span> : null}
              </div>
              <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/60">
                <span className="font-mono text-white/80">/b/{r.slug}</span>
                {r.city ? <span>{r.city}</span> : null}
                <span>Joined {dateFmt.format(new Date(r.created_at))}</span>
                {ownerEmail ? <span className="break-all">Owner {ownerEmail}</span> : null}
              </p>
            </div>
          </div>
          {/* Quick actions: reach the restaurant, open its page, change its status. */}
          <div className="flex flex-wrap items-center gap-2 [&_button]:h-11">
            {r.phone ? (
              <Button asChild variant="ghost" className={headerButton}>
                <a href={whatsappHref(r.phone)} target="_blank" rel="noopener noreferrer">
                  <MessageCircleIcon aria-hidden /> WhatsApp
                </a>
              </Button>
            ) : null}
            {ownerEmail ? (
              <Button asChild variant="ghost" className={headerButton}>
                <a href={`mailto:${ownerEmail}`}>
                  <MailIcon aria-hidden /> Email owner
                </a>
              </Button>
            ) : null}
            {live ? (
              <Button asChild variant="ghost" className={headerButton}>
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
            href={t.key === "overview" ? basePath : `${basePath}?tab=${t.key}`}
            aria-current={tab === t.key ? "page" : undefined}
            className={cn(
              "pressable inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap",
              tab === t.key ? "bg-brand-black text-white" : "border bg-white text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
            {tabCount[t.key] !== undefined ? <span className="ml-1.5 opacity-70 tabular-nums">{tabCount[t.key]}</span> : null}
          </Link>
        ))}
      </nav>

      <Suspense key={`${tab}-${sp.range ?? ""}`} fallback={<TabSkeleton />}>
        {tab === "overview" ? <OverviewTab d={d} /> : null}
        {tab === "analytics" ? (
          <AnalyticsTab restaurantId={r.id} timezone={r.timezone} preset={rangeSchema.parse(sp.range)} basePath={basePath} />
        ) : null}
        {tab === "profile" ? <ProfileTab r={r} /> : null}
        {tab === "menu" ? <MenuTab restaurantId={r.id} /> : null}
        {tab === "codes" ? <CodesTab restaurantId={r.id} /> : null}
        {tab === "team" ? <TeamTab d={d} /> : null}
        {tab === "plan" ? <PlanTab d={d} current={current} renewsAt={renewsAt} /> : null}
        {tab === "activity" ? <ActivityTab restaurantId={r.id} name={r.name} /> : null}
      </Suspense>
    </>
  )
}

type Detail = NonNullable<Awaited<ReturnType<typeof getRestaurantDetailForAdmin>>>
type Subscription = Detail["subscriptions"][number]

/** Last 30 days at a glance, setup health, contact and branches. */
async function OverviewTab({ d }: { d: Detail }) {
  const r = d.restaurant
  const a = await getAnalytics(r.id, resolveRange({ range: "30" }, r.timezone))
  const t = a.totals
  const checklist = [
    { label: "Published", done: Boolean(r.is_published) },
    { label: "Logo added", done: Boolean(r.logo_url) },
    { label: "Menu has items", done: d.counts.menuItems > 0 },
    { label: "QR or NFC code created", done: d.counts.accessPoints > 0 },
    { label: "Phone or email on file", done: Boolean(r.phone || r.email) },
    { label: "Scanned in the last 30 days", done: t.scans > 0 },
  ]
  const doneCount = checklist.filter((c) => c.done).length
  const contact = [
    {
      icon: PhoneIcon,
      label: "Phone",
      value: r.phone ? formatPhoneForDisplay(r.phone) : null,
      href: r.phone ? `tel:${r.phone}` : null,
    },
    { icon: MailIcon, label: "Email", value: r.email, href: r.email ? `mailto:${r.email}` : null },
    { icon: MapPinIcon, label: "Address", value: [r.address, r.city].filter(Boolean).join(", ") || null, href: null },
  ]

  return (
    <>
      <section aria-label="Last 30 days" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile icon={UsersIcon} highlight label="Visitors · 30 days" value={t.visitors} definition="Estimated guests per day, summed." />
        <StatTile icon={ScanLineIcon} label="Scans · 30 days" value={t.scans} definition="QR/NFC scans in the last 30 days." />
        <StatTile icon={UtensilsIcon} label="Menu views · 30 days" value={t.menu_view} definition="Times the menu was opened." />
        <StatTile
          icon={MessageSquareHeartIcon}
          label="Rating · 30 days"
          value={t.ratingAverage === null ? null : t.ratingAverage.toFixed(1)}
          suffix=" / 5"
          definition={`Average guest rating from ${t.feedback} feedback ${t.feedback === 1 ? "form" : "forms"}. Messages stay private to the restaurant.`}
        />
      </section>

      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Card>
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
                  <span className={cn("grid size-5 place-items-center rounded-full", c.done ? "bg-brand-lime" : "bg-muted")}>
                    {c.done ? <CheckIcon className="size-3" aria-hidden /> : <XIcon className="size-3 text-muted-foreground" aria-hidden />}
                  </span>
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
              {contact.map((row) => (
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

        <Card className="md:col-span-2 xl:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center justify-between gap-2">
              Branches
              <span className="text-sm font-semibold text-muted-foreground tabular-nums">{d.branches.length}</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-2 text-sm md:grid-cols-2 xl:grid-cols-1">
              {d.branches.map((b) => (
                <li key={b.id} className="flex items-center gap-3 rounded-xl bg-muted/50 px-3 py-2.5">
                  <StoreIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{b.name}</span>
                    {b.city ? <span className="block text-xs text-muted-foreground">{b.city}</span> : null}
                  </span>
                  {b.is_default ? (
                    <span className="rounded-full bg-brand-black px-2 py-0.5 text-xs font-semibold text-brand-lime">Main</span>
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
  )
}

function TeamTab({ d }: { d: Detail }) {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <Card>
        <CardHeader>
          <CardTitle>Team</CardTitle>
          <CardDescription>Everyone with access to this restaurant&apos;s dashboard.</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="divide-y text-sm">
            {d.team.map((m) => (
              <li key={m.id} className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                <span className="min-w-0">
                  <span className="block font-medium break-words">
                    {m.role === "pin_staff" ? m.display_name : m.profile?.full_name || m.profile?.email || "Unknown"}
                  </span>
                  {/* Counter staff have a hidden, undeliverable address: never show or link it. */}
                  {m.role !== "pin_staff" && m.profile?.full_name && m.profile.email ? (
                    <a href={`mailto:${m.profile.email}`} className="block break-all text-muted-foreground hover:underline">
                      {m.profile.email}
                    </a>
                  ) : null}
                </span>
                <span className="flex shrink-0 items-center gap-1.5 text-xs">
                  <span className="rounded-full bg-muted px-2 py-0.5 font-semibold capitalize">
                    {m.role === "pin_staff" ? "counter staff" : m.role}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 font-semibold capitalize",
                      m.status === "active" ? "bg-brand-lime text-brand-black" : "bg-amber-100 text-amber-900",
                    )}
                  >
                    {m.status}
                  </span>
                  {m.activated_at ? (
                    <span className="text-muted-foreground">since {dateFmt.format(new Date(m.activated_at))}</span>
                  ) : null}
                </span>
              </li>
            ))}
            {d.team.length === 0 ? <li className="py-2 text-muted-foreground">No team members.</li> : null}
          </ul>
        </CardContent>
      </Card>
      <Card className="h-fit">
        <CardHeader>
          <CardTitle>Add an owner</CardTitle>
          <CardDescription>If the restaurant has lost access.</CardDescription>
        </CardHeader>
        <CardContent>
          <AddOwnerForm restaurantId={d.restaurant.id} />
        </CardContent>
      </Card>
    </div>
  )
}

function PlanTab({ d, current, renewsAt }: { d: Detail; current: Subscription | undefined; renewsAt: string | null }) {
  const r = d.restaurant
  return (
    // grid-cols-1 (minmax(0,1fr)): with an implicit auto column the payment line (method,
    // reference, date) widened the column to 544px at 390 instead of truncating.
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Plan</CardTitle>
            <CardDescription>
              {current
                ? `Current: ${current.plan?.name ?? "unknown"} (${current.status.replace("_", " ")})${endPhrase(current.status, renewsAt, { trialing: "trial ends", past_due: "was due", other: "renews" })}`
                : "No plan assigned."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {current ? (
              <div className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm">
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
              Billing is manual in V1. Limits are enforced on new items only; nothing existing is ever hidden. Past due keeps the
              page live for 7 days after the due date.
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
                  <li key={s.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 py-2">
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
      <div className="space-y-4">
        <BillingSection restaurantId={r.id} />
      </div>
    </div>
  )
}

async function ActivityTab({ restaurantId, name }: { restaurantId: string; name: string }) {
  const { rows } = await getAuditLog({ restaurantId, pageSize: 25 })
  return (
    <section aria-labelledby="activity-heading">
      <h2 id="activity-heading" className="mb-3 text-lg font-semibold">
        Recent activity
      </h2>
      <AuditTable rows={rows} showRestaurant={false} />
      <Link
        href={`/super-admin/audit-logs?restaurant=${restaurantId}`}
        className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold underline-offset-4 hover:underline"
      >
        Full audit log for {name}
      </Link>
    </section>
  )
}

/**
 * " · ends 3 Jan 2027", " · renews …" etc., or " · no expiry" for comp plans set decades ahead
 * (same 50-year rule as the restaurants list). Empty when there is no date.
 */
function endPhrase(status: string, iso: string | null, verbs: { trialing: string; past_due: string; other: string }) {
  if (!iso) return ""
  const date = new Date(iso)
  if (date.getTime() - Date.now() > 50 * 365 * 86_400_000) return " · no expiry"
  const verb = status === "trialing" ? verbs.trialing : status === "past_due" ? verbs.past_due : verbs.other
  return ` · ${verb} ${dateFmt.format(date)}`
}

/** yyyy-mm-dd in Pakistan time, for date inputs. */
function ymdKarachi(iso: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date(iso))
}
