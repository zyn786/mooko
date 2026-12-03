import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { ArrowLeftIcon, ExternalLinkIcon } from "lucide-react"
import { z } from "zod"
import { cn } from "cn"
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { StatTile } from "@/features/analytics/components/stat-tile"
import { AuditTable } from "@/features/super-admin/components/audit-table"
import {
  AddOwnerForm,
  AssignPlanForm,
  EndSubscriptionButton,
  ExtendTrialForm,
} from "@/features/super-admin/components/restaurant-admin-panels"
import { StatusActions } from "@/features/super-admin/components/status-actions"
import { getAdminGate } from "@/features/super-admin/guard"
import { getRestaurantDetailForAdmin } from "@/features/super-admin/queries"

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
    <Suspense fallback={<PageSkeleton />}>
      <Detail params={params} searchParams={searchParams} />
    </Suspense>
  )
}

async function Detail({
  params,
  searchParams,
}: Pick<PageProps<"/super-admin/restaurants/[id]">, "params" | "searchParams">) {
  const gate = await getAdminGate()
  if (gate.kind !== "ok") return null
  const { id } = await params
  if (!z.uuid().safeParse(id).success) notFound()
  const d = await getRestaurantDetailForAdmin(id)
  if (!d) notFound()
  const r = d.restaurant
  const current = d.subscriptions.find((s) => ["trialing", "active", "past_due"].includes(s.status))
  const tab: Tab = tabSchema.parse((await searchParams).tab)

  return (
    <>
      <Link href="/super-admin/restaurants" className="mb-4 inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeftIcon className="size-4" aria-hidden /> All restaurants
      </Link>
      <PageHeader
        title={r.name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Badge className="capitalize">{r.status}</Badge>
            {r.is_published ? <Badge variant="secondary">Published</Badge> : <Badge variant="outline">Not published</Badge>}
            <span>/b/{r.slug}</span>
            {r.category?.name ? <span>· {r.category.name}</span> : null}
            <span>· created {dateFmt.format(new Date(r.created_at))}</span>
          </span>
        }
        actions={
          <div className="flex items-center gap-2">
            {r.status === "active" && r.is_published ? (
              <Button asChild variant="outline" className="h-11 bg-white">
                <Link href={`/b/${r.slug}`} target="_blank" rel="noopener">
                  Public page <ExternalLinkIcon aria-hidden />
                </Link>
              </Button>
            ) : null}
            <StatusActions restaurantId={r.id} name={r.name} status={r.status} />
          </div>
        }
      />

      <nav aria-label="Restaurant sections" className="no-scrollbar -mx-1 mb-6 flex gap-1 overflow-x-auto px-1">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={t.key === "overview" ? `/super-admin/restaurants/${r.id}` : `/super-admin/restaurants/${r.id}?tab=${t.key}`}
            aria-current={tab === t.key ? "page" : undefined}
            className={cn(
              "pressable inline-flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm font-semibold",
              tab === t.key ? "bg-brand-black text-white" : "bg-white text-muted-foreground ring-1 ring-black/[0.06] hover:text-foreground",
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
        <StatTile label="Menu items" value={d.counts.menuItems} definition="Items on the restaurant's menu (including hidden)." />
        <StatTile label="QR & NFC codes" value={d.counts.accessPoints} definition="Codes and tags created." />
        <StatTile label="Scans (30 days)" value={d.counts.scans30} definition="QR/NFC scans in the last 30 days." />
        <StatTile label="Feedback (30 days)" value={d.counts.feedback30} definition="Private feedback in the last 30 days." />
      </section>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Branches</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y text-sm">
              {d.branches.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 py-2">
                  <span>{b.name}{b.city ? ` · ${b.city}` : ""}</span>
                  <span className="text-muted-foreground">
                    {b.is_default ? "Main" : ""}
                    {!b.is_active ? " Inactive" : ""}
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
            <dl className="grid grid-cols-[6rem_1fr] gap-y-2 text-sm">
              <dt className="text-muted-foreground">Phone</dt><dd>{r.phone ?? "—"}</dd>
              <dt className="text-muted-foreground">Email</dt><dd className="break-all">{r.email ?? "—"}</dd>
              <dt className="text-muted-foreground">Address</dt><dd>{[r.address, r.city].filter(Boolean).join(", ") || "—"}</dd>
              <dt className="text-muted-foreground">Time zone</dt><dd>{r.timezone}</dd>
            </dl>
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
                ? `Current: ${current.plan?.name ?? "unknown"} (${current.status})${current.ends_at ? ` until ${dateFmt.format(new Date(current.ends_at))}` : ""}`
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
            <AssignPlanForm restaurantId={r.id} plans={d.plans} />
            {current?.status === "trialing" ? (
              <div className="border-t pt-4">
                <p className="mb-2 text-sm font-semibold">Extend trial</p>
                <ExtendTrialForm restaurantId={r.id} />
              </div>
            ) : null}
            <p className="text-xs text-muted-foreground">Billing is manual in V1. Plan limits are recorded, not enforced yet.</p>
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