import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { ChevronLeftIcon, ChevronRightIcon, CreditCardIcon } from "lucide-react"
import { z } from "zod"
import { cn } from "cn"
import { EmptyState, PageHeader } from "@/components/dashboard/page-states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { AdminSectionTabs } from "@/features/super-admin/components/section-tabs"
import { getAdminGate } from "@/features/super-admin/guard"
import { ADMIN_PAGE_SIZE, listSubscriptionsForAdmin, SUBSCRIPTION_STATUSES } from "@/features/super-admin/queries"
import { formatMoney } from "@/lib/money"
import { AdminTableSkeleton } from "@/components/dashboard/page-skeletons"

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

type Row = Awaited<ReturnType<typeof listSubscriptionsForAdmin>>["rows"][number]

/** One "ends" date per row: the trial's end while trialing, otherwise the paid-through date. */
function endsLabel(s: Row) {
  if (s.status === "trialing") return s.trialEndsAt ? `Trial ends ${dateFmt.format(new Date(s.trialEndsAt))}` : "Trial"
  const paid = paidThroughLabel(s.paidThrough)
  return paid === "—" ? "—" : paid === "No expiry" ? paid : `Paid through ${paid}`
}

function StatusBadge({ status }: { status: string }) {
  return <Badge variant={BADGE[status as keyof typeof BADGE] ?? "outline"}>{LABEL[status] ?? status}</Badge>
}

export default function SubscriptionsPage({ searchParams }: PageProps<"/super-admin/subscriptions">) {
  return (
    <Suspense fallback={<AdminTableSkeleton />}>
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
            aria-current={filter.status === s ? "true" : undefined}
            className={cn(
              "pressable inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm font-semibold",
              filter.status === s
                ? "bg-brand-black text-white"
                : "bg-white text-muted-foreground border hover:text-foreground",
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
        <>
          {/* Phones: one card per subscription; the whole card opens the restaurant's plan tab. */}
          <ul className="space-y-3 md:hidden">
            {rows.map((s) => (
              <li key={s.id} className="relative rounded-2xl border bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  {s.restaurant ? (
                    <Link
                      href={`/super-admin/restaurants/${s.restaurant.id}?tab=plan`}
                      className="min-w-0 font-heading font-semibold break-words after:absolute after:inset-0 after:rounded-2xl after:content-['']"
                    >
                      {s.restaurant.name}
                    </Link>
                  ) : (
                    <span className="font-heading font-semibold">Deleted restaurant</span>
                  )}
                  <StatusBadge status={s.status} />
                </div>
                <p className="mt-1 text-sm">
                  <span className="font-medium">{s.plan?.name ?? "No plan"}</span>
                  {s.plan ? (
                    <span className="text-muted-foreground">
                      {" "}
                      · {formatMoney(s.plan.priceMinor)} / {s.plan.billingPeriod}
                    </span>
                  ) : null}
                </p>
                <p className="text-sm text-muted-foreground">{endsLabel(s)}</p>
                <p className="mt-2 truncate border-t pt-2 text-xs text-muted-foreground">
                  {s.ownerEmail ?? "No owner"}
                  {s.lastPayment ? ` · last paid ${formatMoney(s.lastPayment.amountMinor, s.lastPayment.currency)}` : ""}
                </p>
              </li>
            ))}
          </ul>

          {/* Tablets: four columns. Desktop adds the last payment, wide screens the sign-up date. */}
          <div className="hidden overflow-hidden rounded-2xl border bg-white md:block">
            <table className="w-full text-sm">
              <caption className="sr-only">Subscriptions</caption>
              <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-2.5 font-medium">Restaurant</th>
                  <th scope="col" className="hidden px-3 py-2.5 font-medium xl:table-cell">Registered</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Plan</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Status</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Ends</th>
                  <th scope="col" className="hidden px-4 py-2.5 text-right font-medium lg:table-cell">Last payment</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id} className="relative border-t transition-colors hover:bg-muted/40">
                    <td className="max-w-0 px-4 py-3">
                      {s.restaurant ? (
                        <Link
                          href={`/super-admin/restaurants/${s.restaurant.id}?tab=plan`}
                          className="block truncate font-medium after:absolute after:inset-0 after:content-[''] hover:underline"
                        >
                          {s.restaurant.name}
                        </Link>
                      ) : (
                        <span className="font-medium">Deleted restaurant</span>
                      )}
                      <span className="block truncate text-xs text-muted-foreground">
                        {s.ownerEmail ?? "No owner"}
                        {s.notes ? ` · ${s.notes}` : ""}
                      </span>
                    </td>
                    <td className="hidden px-3 py-3 whitespace-nowrap text-muted-foreground xl:table-cell">
                      {s.restaurant ? dateFmt.format(new Date(s.restaurant.createdAt)) : "—"}
                    </td>
                    <td className="px-3 py-3">
                      {s.plan ? (
                        <>
                          {s.plan.name}
                          <span className="block text-xs whitespace-nowrap text-muted-foreground">
                            {formatMoney(s.plan.priceMinor)} / {s.plan.billingPeriod}
                          </span>
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge status={s.status} />
                    </td>
                    <td className="px-3 py-3 text-muted-foreground">{endsLabel(s)}</td>
                    <td className="hidden px-4 py-3 text-right whitespace-nowrap lg:table-cell">
                      {s.lastPayment ? (
                        <>
                          <span className="font-semibold tabular-nums">
                            {formatMoney(s.lastPayment.amountMinor, s.lastPayment.currency)}
                          </span>
                          {s.lastPayment.reviewedAt ? (
                            <span className="block text-xs text-muted-foreground">
                              {dateFmt.format(new Date(s.lastPayment.reviewedAt))}
                            </span>
                          ) : null}
                        </>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {pages > 1 ? (
        <nav aria-label="Pagination" className="mt-6 flex items-center justify-between gap-2">
          {filter.page > 1 ? (
            <Button asChild variant="outline" className="h-11 bg-white">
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
            <Button asChild variant="outline" className="h-11 bg-white">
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
