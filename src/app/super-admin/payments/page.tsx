import type { Metadata } from "next"
import { AdminSectionHeader } from "@/features/super-admin/components/section-header"
import Link from "next/link"
import { Suspense } from "react"
import { ChevronLeftIcon, ChevronRightIcon, ReceiptTextIcon } from "lucide-react"
import { z } from "zod"
import { cn } from "cn"
import { EmptyState } from "@/components/dashboard/page-states"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { getAdminGate } from "@/features/super-admin/guard"
import { ADMIN_PAGE_SIZE } from "@/features/super-admin/queries"
import { hasAnyPaymentForAdmin, listPaymentsForAdmin, PAYMENT_STATUSES } from "@/features/subscriptions/admin-queries"
import { formatMoney } from "@/lib/money"
import { AdminTableSkeleton } from "@/components/dashboard/page-skeletons"

export const metadata: Metadata = { title: "Payments" }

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
    <Suspense fallback={<AdminTableSkeleton />}>
      <Payments searchParams={searchParams} />
    </Suspense>
  )
}

async function Payments({ searchParams }: Pick<PageProps<"/super-admin/payments">, "searchParams">) {
  const gate = await getAdminGate()
  if (gate.kind !== "ok") return null
  const filter = filterSchema.parse(await searchParams)
  const [{ rows, total }, anyPayment] = await Promise.all([listPaymentsForAdmin(filter, ADMIN_PAGE_SIZE), hasAnyPaymentForAdmin()])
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
      <AdminSectionHeader section="billing" description="Verify owners' manual payments." />

      {anyPayment ? (
      <nav aria-label="Filter by status" className="no-scrollbar -mx-1 mb-6 flex gap-2 overflow-x-auto px-1">
        {(["current", "all", ...PAYMENT_STATUSES] as const).map((s) => (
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
      ) : null}

      {rows.length === 0 ? (
        <EmptyState
          icon={<ReceiptTextIcon className="size-5" aria-hidden />}
          title={anyPayment ? "No payments here" : "No payments yet"}
          body={
            anyPayment
              ? "Nothing with this status. New submissions from restaurant owners appear under To review."
              : "When an owner pays by bank transfer or wallet and sends proof, it appears here for you to verify."
          }
        />
      ) : (
        <>
          {/* Phones: one card per payment; the whole card opens it. */}
          <ul className="space-y-3 md:hidden">
            {rows.map((p) => (
              <li key={p.id} className="relative rounded-2xl border bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <Link
                    href={`/super-admin/payments/${p.id}`}
                    className="min-w-0 font-heading font-semibold break-words after:absolute after:inset-0 after:rounded-2xl after:content-['']"
                  >
                    {p.restaurant?.name ?? "Deleted restaurant"}
                  </Link>
                  <Badge variant={BADGE[p.status as keyof typeof BADGE] ?? "outline"}>{LABEL[p.status] ?? p.status}</Badge>
                </div>
                <p className="mt-1 font-heading text-xl font-bold tabular-nums">{formatMoney(p.amountMinor, p.currency)}</p>
                <p className="text-sm text-muted-foreground">
                  {p.plan?.name ?? "Plan"} · {p.method?.name ?? "Payment"} · {dateFmt.format(new Date(p.submittedAt))}
                </p>
                <p className="mt-2 truncate border-t pt-2 text-xs text-muted-foreground">
                  Ref <span className="font-mono text-foreground">{p.transactionReference}</span>
                  {p.owner?.email ? ` · ${p.owner.email}` : ""}
                </p>
              </li>
            ))}
          </ul>

          {/* Tablets: five columns. Desktop adds method and reference. */}
          <div className="hidden overflow-hidden rounded-2xl border bg-white md:block">
            <table className="w-full text-sm">
              <caption className="sr-only">Payment verification requests</caption>
              <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-2.5 font-medium">Restaurant</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Plan</th>
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">Amount</th>
                  <th scope="col" className="hidden px-3 py-2.5 font-medium lg:table-cell">Method & reference</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Submitted</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id} className="relative border-t transition-colors hover:bg-muted/40">
                    <td className="max-w-0 px-4 py-3">
                      {/* The name's ::after covers the row, so the whole row opens the payment. */}
                      <Link
                        href={`/super-admin/payments/${p.id}`}
                        className="block truncate font-medium after:absolute after:inset-0 after:content-[''] hover:underline"
                      >
                        {p.restaurant?.name ?? "Deleted restaurant"}
                      </Link>
                      <span className="block truncate text-xs text-muted-foreground">{p.owner?.email ?? "No owner"}</span>
                    </td>
                    <td className="px-3 py-3">{p.plan?.name ?? "—"}</td>
                    <td className="px-3 py-3 text-right font-semibold whitespace-nowrap tabular-nums">
                      {formatMoney(p.amountMinor, p.currency)}
                    </td>
                    <td className="hidden max-w-0 px-3 py-3 lg:table-cell">
                      <span className="block truncate">{p.method?.name ?? "—"}</span>
                      <span className="block truncate font-mono text-xs text-muted-foreground">{p.transactionReference}</span>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">{dateFmt.format(new Date(p.submittedAt))}</td>
                    <td className="px-4 py-3">
                      <Badge variant={BADGE[p.status as keyof typeof BADGE] ?? "outline"}>{LABEL[p.status] ?? p.status}</Badge>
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
