import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { ArrowLeftIcon, ExternalLinkIcon } from "lucide-react"
import { z } from "zod"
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
} from "@/features/super-admin/components/restaurant-admin-panels"
import { StatusActions } from "@/features/super-admin/components/status-actions"
import { getAdminGate } from "@/features/super-admin/guard"
import { getRestaurantDetailForAdmin } from "@/features/super-admin/queries"

export const metadata: Metadata = { title: "Restaurant" }

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" })

export default function RestaurantAdminDetail({ params }: PageProps<"/super-admin/restaurants/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Detail params={params} />
    </Suspense>
  )
}

async function Detail({ params }: Pick<PageProps<"/super-admin/restaurants/[id]">, "params">) {
  const gate = await getAdminGate()
  if (gate.kind !== "ok") return null
  const { id } = await params
  if (!z.uuid().safeParse(id).success) notFound()
  const d = await getRestaurantDetailForAdmin(id)
  if (!d) notFound()
  const r = d.restaurant
  const current = d.subscriptions.find((s) => ["trialing", "active", "past_due"].includes(s.status))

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

      <section aria-label="Usage" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="Menu items" value={d.counts.menuItems} definition="Items on the restaurant's menu (including hidden)." />
        <StatTile label="QR & NFC codes" value={d.counts.accessPoints} definition="Codes and tags created." />
        <StatTile label="Scans (30 days)" value={d.counts.scans30} definition="QR/NFC scans in the last 30 days." />
        <StatTile label="Feedback (30 days)" value={d.counts.feedback30} definition="Private feedback in the last 30 days." />
      </section>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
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
            <p className="text-xs text-muted-foreground">Billing is manual in V1. Plan limits are recorded, not enforced yet.</p>
          </CardContent>
        </Card>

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

      <h2 className="mt-8 mb-3 text-lg font-semibold">Audit trail</h2>
      <AuditTable rows={d.audit} showRestaurant={false} />
    </>
  )
}
