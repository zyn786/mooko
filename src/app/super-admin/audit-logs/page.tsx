import type { Metadata } from "next"
import { AdminSectionHeader } from "@/features/super-admin/components/section-header"
import Link from "next/link"
import { Suspense } from "react"
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { cn } from "cn"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import { AuditTable } from "@/features/super-admin/components/audit-table"
import { getAdminGate } from "@/features/super-admin/guard"
import { getAuditLog } from "@/features/super-admin/queries"
import { AdminFeedSkeleton } from "@/components/dashboard/page-skeletons"

export const metadata: Metadata = { title: "Audit log" }

// Prefixes: "payment" covers payment., payment_method. and payment_verification.; "menu" covers menu_item. etc.
const FILTERS = [
  { key: "", label: "All" },
  { key: "restaurant.", label: "Restaurants" },
  { key: "member.", label: "Team" },
  { key: "menu", label: "Menu" },
  { key: "payment", label: "Payments" },
  { key: "subscription.", label: "Subscriptions" },
  { key: "plan.", label: "Plans" },
  { key: "business_category.", label: "Categories" },
  { key: "admin.", label: "Admins" },
]

const filterSchema = z.object({
  action: z.enum(FILTERS.map((f) => f.key) as [string, ...string[]]).catch(""),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
  /** Optional: one restaurant's trail (linked from its Activity tab). */
  restaurant: z.uuid().optional().catch(undefined),
  /** Optional: every entry written by one app request (the "ref" on each entry). */
  request: z.uuid().optional().catch(undefined),
  /** "hide": leave out automatic entries (no actor: triggers, scheduled jobs). */
  auto: z.enum(["hide"]).optional().catch(undefined),
})

export default function AuditLogPage({ searchParams }: PageProps<"/super-admin/audit-logs">) {
  return (
    <Suspense fallback={<AdminFeedSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  )
}

async function Content({ searchParams }: Pick<PageProps<"/super-admin/audit-logs">, "searchParams">) {
  const gate = await getAdminGate()
  if (gate.kind !== "ok") return null
  const filter = filterSchema.parse(await searchParams)
  const { rows, total, pageSize } = await getAuditLog({
    page: filter.page,
    action: filter.action || undefined,
    restaurantId: filter.restaurant,
    requestId: filter.request,
    hideAutomatic: filter.auto === "hide",
  })
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const href = (action: string, page = 1, auto = filter.auto) => {
    const p = new URLSearchParams()
    if (action) p.set("action", action)
    if (auto) p.set("auto", auto)
    if (page > 1) p.set("page", String(page))
    if (filter.restaurant) p.set("restaurant", filter.restaurant)
    if (filter.request) p.set("request", filter.request)
    return `/super-admin/audit-logs${p.size ? `?${p}` : ""}`
  }

  return (
    <>
      <AdminSectionHeader section="security" description="Append-only record of sensitive actions. Entries can't be edited or deleted." />
      {filter.restaurant ? (
        <p className="mb-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-full bg-brand-lime px-3 py-1 font-semibold text-brand-black">
            One restaurant{rows[0]?.restaurantName ? `: ${rows[0].restaurantName}` : ""}
          </span>
          <Link href="/super-admin/audit-logs" className="min-h-11 content-center font-medium underline-offset-4 hover:underline">
            Show all restaurants
          </Link>
        </p>
      ) : null}
      {filter.request ? (
        <p className="mb-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-full bg-brand-lime px-3 py-1 font-semibold text-brand-black">
            One request: <span className="font-mono">{filter.request.slice(0, 8)}</span>
          </span>
          <Link href="/super-admin/audit-logs" className="min-h-11 content-center font-medium underline-offset-4 hover:underline">
            Show all entries
          </Link>
        </p>
      ) : null}
      <nav aria-label="Filter by area" className="no-scrollbar -mx-1 mb-6 flex gap-2 overflow-x-auto px-1 pb-1">
        {FILTERS.map((f) => (
          <Link
            key={f.label}
            href={href(f.key)}
            aria-current={filter.action === f.key ? "true" : undefined}
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-medium whitespace-nowrap",
              filter.action === f.key ? "border-brand-black bg-brand-black text-white" : "bg-white hover:bg-muted",
            )}
          >
            {f.label}
          </Link>
        ))}
        <span aria-hidden className="mx-1 w-px shrink-0 self-stretch bg-border" />
        <Link
          href={href(filter.action, 1, filter.auto ? undefined : "hide")}
          aria-current={filter.auto ? "true" : undefined}
          title="Entries recorded by the database or a scheduled job, with no person behind them"
          className={cn(
            "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-dashed px-4 text-sm font-medium whitespace-nowrap",
            filter.auto ? "border-solid border-brand-black bg-brand-black text-white" : "border-input bg-white hover:bg-muted",
          )}
        >
          {filter.auto ? <CheckIcon className="size-4" aria-hidden /> : null}
          Hide automatic
        </Link>
      </nav>
      <p className="mb-3 text-sm text-muted-foreground">
        {total.toLocaleString("en-PK")} {total === 1 ? "entry" : "entries"} · times in Pakistan time
      </p>
      <AuditTable rows={rows} grouped />
      {pages > 1 ? (
        <nav aria-label="Pagination" className="mt-6 flex items-center justify-between gap-2">
          {filter.page > 1 ? (
            <Button asChild variant="outline" className="h-11 bg-white">
              <Link href={href(filter.action, filter.page - 1)}>
                <ChevronLeftIcon aria-hidden /> Newer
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
              <Link href={href(filter.action, filter.page + 1)}>
                Older <ChevronRightIcon aria-hidden />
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
