import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { ChevronLeftIcon, ChevronRightIcon, CreditCardIcon } from "lucide-react"
import { z } from "zod"
import { cn } from "cn"
import { EmptyState, PageHeader, PageSkeleton } from "@/components/dashboard/page-states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { AdminSectionTabs } from "@/features/super-admin/components/section-tabs"
import { getAdminGate } from "@/features/super-admin/guard"
import { ADMIN_PAGE_SIZE, listSubscriptionsForAdmin, SUBSCRIPTION_STATUSES } from "@/features/super-admin/queries"
import { formatMoney } from "@/lib/money"

export const metadata: Metadata = { title: "Subscriptions" }

const filterSchema = z.object({
  status: z.enum(["current", "all", ...SUBSCRIPTION_STATUSES]).catch("current"),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
})

const LABEL: Record<string, string> = {
  current: "Current",
  all: "All",
  trialing: "Trial",
  active: "Active",
  past_due: "Past due",
  cancelled: "Cancelled",
  expired: "Expired",
}
const BADGE = {
  trialing: "outline",
  active: "default",
  past_due: "destructive",
  cancelled: "secondary",
  expired: "secondary",
} as const
const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" })

/** Grandfathered accounts carry a ~100-year period; show that as "No expiry". */
function paidThroughLabel(value: string | null) {
  if (!value) return "—"
  const d = new Date(value)
  return d.getUTCFullYear() - new Date().getUTCFullYear() > 50 ? "No expiry" : dateFmt.format(d)
}

export default function SubscriptionsPage({ searchParams }: PageProps<"/super-admin/subscriptions">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Subscriptions searchParams={searchParams} />
    </Suspense>
  )
}

async function Subscriptions({ searchParams }: Pick<PageProps<"/super-admin/subscriptions">, "searchParams">) {
  const gate = await getAdminGate()
  if (gate.kind !== "ok") return null
  const filter = filterSchema.parse(await searchParams)
  const { rows, total } = await listSubscriptionsForAdmin(filter)
  const pages = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE))
  const href = (patch: Partial<typeof filter>) => {
    const next = { ...filter, page: 1, ...patch }
    const p = new URLSearchParams()
    if (next.status !== "current") p.set("status", next.status)
    if (next.page > 1) p.set("page", String(next.page))
    return `/super-admin/subscriptions${p.size ? `?${p}` : ""}`
  }

  return (
    <>
      <PageHeader title="Subscriptions" description="Every restaurant's plan and trial, and the plans owners can buy." />
      <AdminSectionTabs section="subscriptions" />

      <nav aria-label="Filter by status" className="no-scrollbar -mx-1 mb-6 flex gap-2 overflow-x-auto px-1">
        {(["current", "all", ...SUBSCRIPTION_STATUSES] as const).map((s) => (
          <Link
            key={s}
            href={href({ status: s })}
            scroll={false}
            aria-current={filter.status === s ? "true" : undefined}
            className={cn(
              "pressable inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-semibold",
              filter.status === s
                ? "bg-brand-black text-white"
                : "bg-white text-muted-foreground ring-1 ring-black/[0.06] hover:text-foreground",
            )}
          >
            {LABEL[s]}
          </Link>
        ))}
      </nav>

      {rows.length === 0 ? (
        <EmptyState
          icon={<CreditCardIcon className="size-5" aria-hidden />}
          title="No subscriptions here"
          body="Assign a plan from a restaurant's page."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-[0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-black/[0.05]">
          <table className="w-full min-w-[64rem] text-sm">
            <caption className="sr-only">Subscriptions</caption>
            <thead className="border-b text-left text-xs tracking-wide text-muted-foreground uppercase">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Restaurant
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Owner
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Registered
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Plan
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Status
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Trial ends
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Last payment
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Paid through
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3">
                    {s.restaurant ? (
                      <Link
                        href={`/super-admin/restaurants/${s.restaurant.id}?tab=plan`}
                        className="relative hit-target font-medium underline-offset-4 hover:underline"
                      >
                        {s.restaurant.name}
                      </Link>
                    ) : (
                      "—"
                    )}
                    {s.notes ? <span className="block max-w-xs truncate text-xs text-muted-foreground">{s.notes}</span> : null}
                  </td>
                  <td className="max-w-[14rem] truncate px-4 py-3 text-muted-foreground">{s.ownerEmail ?? "—"}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {s.restaurant ? dateFmt.format(new Date(s.restaurant.createdAt)) : "—"}
                  </td>
                  <td className="px-4 py-3">
                    {s.plan ? (
                      <>
                        {s.plan.name}
                        <span className="block text-xs text-muted-foreground">
                          {formatMoney(s.plan.priceMinor)} / {s.plan.billingPeriod}
                        </span>
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={BADGE[s.status as keyof typeof BADGE] ?? "outline"}>{LABEL[s.status] ?? s.status}</Badge>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{s.trialEndsAt ? dateFmt.format(new Date(s.trialEndsAt)) : "—"}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {s.lastPayment ? (
                      <>
                        <span className="tabular-nums">{formatMoney(s.lastPayment.amountMinor, s.lastPayment.currency)}</span>
                        {s.lastPayment.reviewedAt ? (
                          <span className="block text-xs text-muted-foreground">
                            {dateFmt.format(new Date(s.lastPayment.reviewedAt))}
                          </span>
                        ) : null}
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{paidThroughLabel(s.paidThrough)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 ? (
        <nav aria-label="Pagination" className="mt-6 flex items-center justify-between gap-2">
          {filter.page > 1 ? (
            <Button asChild variant="outline" className="min-h-11 bg-white">
              <Link href={href({ page: filter.page - 1 })}>
                <ChevronLeftIcon aria-hidden /> Previous
              </Link>
            </Button>
          ) : (
            <span />
          )}
          <span className="text-sm text-muted-foreground">
            Page {filter.page} of {pages}
          </span>
          {filter.page < pages ? (
            <Button asChild variant="outline" className="min-h-11 bg-white">
              <Link href={href({ page: filter.page + 1 })}>
                Next <ChevronRightIcon aria-hidden />
              </Link>
            </Button>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </>
  )
}
