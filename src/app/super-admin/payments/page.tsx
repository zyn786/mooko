import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { ChevronLeftIcon, ChevronRightIcon, ReceiptTextIcon } from "lucide-react"
import { z } from "zod"
import { cn } from "cn"
import { EmptyState, PageHeader, PageSkeleton } from "@/components/dashboard/page-states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { AdminSectionTabs } from "@/features/super-admin/components/section-tabs"
import { getAdminGate } from "@/features/super-admin/guard"
import { ADMIN_PAGE_SIZE } from "@/features/super-admin/queries"
import { listPaymentsForAdmin, PAYMENT_STATUSES } from "@/features/subscriptions/admin-queries"
import { formatMoney } from "@/lib/money"

export const metadata: Metadata = { title: "Payment verifications" }

const filterSchema = z.object({
  status: z.enum(["current", "all", ...PAYMENT_STATUSES]).catch("current"),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
})

const LABEL: Record<string, string> = {
  current: "To review",
  all: "All",
  pending: "Pending",
  under_review: "Under review",
  approved: "Approved",
  rejected: "Rejected",
  cancelled: "Cancelled",
}
const BADGE = {
  pending: "default",
  under_review: "outline",
  approved: "secondary",
  rejected: "destructive",
  cancelled: "outline",
} as const
const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" })

export default function PaymentsPage({ searchParams }: PageProps<"/super-admin/payments">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Payments searchParams={searchParams} />
    </Suspense>
  )
}

async function Payments({ searchParams }: Pick<PageProps<"/super-admin/payments">, "searchParams">) {
  const gate = await getAdminGate()
  if (gate.kind !== "ok") return null
  const filter = filterSchema.parse(await searchParams)
  const { rows, total } = await listPaymentsForAdmin(filter, ADMIN_PAGE_SIZE)
  const pages = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE))
  const href = (patch: Partial<typeof filter>) => {
    const next = { ...filter, page: 1, ...patch }
    const p = new URLSearchParams()
    if (next.status !== "current") p.set("status", next.status)
    if (next.page > 1) p.set("page", String(next.page))
    return `/super-admin/payments${p.size ? `?${p}` : ""}`
  }

  return (
    <>
      <PageHeader title="Payments" description="Verify owners' manual payments, and manage the accounts they pay into." />
      <AdminSectionTabs section="payments" />

      <nav aria-label="Filter by status" className="no-scrollbar -mx-1 mb-6 flex gap-2 overflow-x-auto px-1">
        {(["current", "all", ...PAYMENT_STATUSES] as const).map((s) => (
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
          icon={<ReceiptTextIcon className="size-5" aria-hidden />}
          title="No payments here"
          body="New submissions from restaurant owners will appear here."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-[0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-black/[0.05]">
          <table className="w-full min-w-[48rem] text-sm">
            <caption className="sr-only">Payment verification requests</caption>
            <thead className="border-b text-left text-xs tracking-wide text-muted-foreground uppercase">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Restaurant
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Owner
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Plan
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Amount
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Method
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Reference
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Submitted
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3">
                    {p.restaurant ? (
                      <Link href={`/super-admin/payments/${p.id}`} className="font-medium underline-offset-4 hover:underline">
                        {p.restaurant.name}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{p.owner?.email ?? "—"}</td>
                  <td className="px-4 py-3">{p.plan?.name ?? "—"}</td>
                  <td className="px-4 py-3 whitespace-nowrap tabular-nums">{formatMoney(p.amountMinor, p.currency)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{p.method?.name ?? "—"}</td>
                  <td className="px-4 py-3 font-mono text-xs">{p.transactionReference}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{dateFmt.format(new Date(p.submittedAt))}</td>
                  <td className="px-4 py-3">
                    <Badge variant={BADGE[p.status as keyof typeof BADGE] ?? "outline"}>{LABEL[p.status] ?? p.status}</Badge>
                  </td>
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
