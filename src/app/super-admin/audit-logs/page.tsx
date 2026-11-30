import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { cn } from "cn"
import { z } from "zod"
import { PageHeader, PageSkeleton } from "@/components/dashboard/page-states"
import { Button } from "@/components/ui/button"
import { AuditTable } from "@/features/super-admin/components/audit-table"
import { getAdminGate } from "@/features/super-admin/guard"
import { getAuditLog } from "@/features/super-admin/queries"

export const metadata: Metadata = { title: "Audit log" }

const FILTERS = [
  { key: "", label: "All" },
  { key: "restaurant.", label: "Restaurants" },
  { key: "member.", label: "Team" },
  { key: "admin.", label: "Admins" },
  { key: "subscription.", label: "Subscriptions" },
  { key: "plan.", label: "Plans" },
  { key: "business_category.", label: "Categories" },
]

const filterSchema = z.object({
  action: z.enum(FILTERS.map((f) => f.key) as [string, ...string[]]).catch(""),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
})

export default function AuditLogPage({ searchParams }: PageProps<"/super-admin/audit-logs">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  )
}

async function Content({ searchParams }: Pick<PageProps<"/super-admin/audit-logs">, "searchParams">) {
  const gate = await getAdminGate()
  if (gate.kind !== "ok") return null
  const filter = filterSchema.parse(await searchParams)
  const { rows, total, pageSize } = await getAuditLog({ page: filter.page, action: filter.action || undefined })
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const href = (action: string, page = 1) => {
    const p = new URLSearchParams()
    if (action) p.set("action", action)
    if (page > 1) p.set("page", String(page))
    return `/super-admin/audit-logs${p.size ? `?${p}` : ""}`
  }

  return (
    <>
      <PageHeader title="Audit log" description="Append-only record of sensitive actions. Entries can't be edited or deleted." />
      <nav aria-label="Filter by area" className="-mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1">
        {FILTERS.map((f) => (
          <Link
            key={f.label}
            href={href(f.key)}
            aria-current={filter.action === f.key ? "true" : undefined}
            className={cn(
              "inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-medium whitespace-nowrap",
              filter.action === f.key ? "border-brand-black bg-brand-black text-white" : "bg-white hover:bg-muted",
            )}
          >
            {f.label}
          </Link>
        ))}
      </nav>
      <AuditTable rows={rows} />
      {pages > 1 ? (
        <nav aria-label="Pagination" className="mt-6 flex items-center justify-between gap-2">
          {filter.page > 1 ? (
            <Button asChild variant="outline" className="h-11 bg-white">
              <Link href={href(filter.action, filter.page - 1)}><ChevronLeftIcon aria-hidden /> Newer</Link>
            </Button>
          ) : <span />}
          <span className="text-sm text-muted-foreground">Page {filter.page} of {pages}</span>
          {filter.page < pages ? (
            <Button asChild variant="outline" className="h-11 bg-white">
              <Link href={href(filter.action, filter.page + 1)}>Older <ChevronRightIcon aria-hidden /></Link>
            </Button>
          ) : <span />}
        </nav>
      ) : null}
    </>
  )
}
