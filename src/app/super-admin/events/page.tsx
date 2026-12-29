import type { Metadata } from "next"
import { AdminSectionHeader } from "@/features/super-admin/components/section-header"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { CheckCircle2Icon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { cn } from "cn"
import { z } from "zod"
import { isV2Enabled } from "@/config/flags"
import { EmptyState } from "@/components/dashboard/page-states"
import { AdminFeedSkeleton } from "@/components/dashboard/page-skeletons"
import { Button } from "@/components/ui/button"
import { ReplayButton } from "@/features/events/components/replay-button"
import { getAdminGate } from "@/features/super-admin/guard"
import { listProblemDeliveries, type ProblemStatus } from "@/lib/engines/events"

export const metadata: Metadata = { title: "Event deliveries" }

const TABS: { key: ProblemStatus; label: string; empty: string; body: string }[] = [
  {
    key: "dead",
    label: "Dead",
    empty: "No dead deliveries",
    body: "Deliveries land here after their last retry fails. Replay one once its cause is fixed.",
  },
  {
    key: "failed",
    label: "Retrying",
    empty: "Nothing is retrying",
    body: "Failed deliveries wait here between retries (1 min, 5 min, 30 min, 2 h, 12 h).",
  },
]

const filterSchema = z.object({
  status: z.enum(["dead", "failed"]).catch("dead"),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
})

const when = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Karachi",
})

export default function EventDeliveriesPage({ searchParams }: PageProps<"/super-admin/events">) {
  if (!isV2Enabled("EVENTS")) notFound()
  return (
    <Suspense fallback={<AdminFeedSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  )
}

async function Content({ searchParams }: Pick<PageProps<"/super-admin/events">, "searchParams">) {
  const gate = await getAdminGate()
  if (gate.kind !== "ok") return null
  const filter = filterSchema.parse(await searchParams)
  const { rows, total, pageSize, counts } = await listProblemDeliveries({ status: filter.status, page: filter.page })
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const tab = TABS.find((t) => t.key === filter.status) ?? TABS[0]
  const href = (status: ProblemStatus, page = 1) => {
    const p = new URLSearchParams()
    if (status !== "dead") p.set("status", status)
    if (page > 1) p.set("page", String(page))
    return `/super-admin/events${p.size ? `?${p}` : ""}`
  }

  return (
    <>
      <AdminSectionHeader
        section="security"
        description="Background deliveries that failed: replay them once the cause is fixed. Payloads hold ids and numbers only."
      />
      <nav aria-label="Delivery status" className="no-scrollbar -mx-1 mb-6 flex gap-2 overflow-x-auto px-1 pb-1">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={href(t.key)}
            aria-current={filter.status === t.key ? "true" : undefined}
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium whitespace-nowrap",
              filter.status === t.key ? "border-brand-black bg-brand-black text-white" : "bg-white hover:bg-muted",
            )}
          >
            {t.label}
            <span className="font-mono tabular-nums">{counts[t.key].toLocaleString("en-PK")}</span>
          </Link>
        ))}
      </nav>

      {rows.length === 0 ? (
        <EmptyState icon={<CheckCircle2Icon aria-hidden />} title={tab.empty} body={tab.body} />
      ) : (
        <>
          <p className="mb-3 text-sm text-muted-foreground">
            {total.toLocaleString("en-PK")} {total === 1 ? "delivery" : "deliveries"} · times in Pakistan time
          </p>
          <ul className="space-y-3">
            {rows.map((d) => (
              <li key={d.id} className="rounded-2xl border bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <p className="font-mono text-sm font-semibold break-all">{d.eventType}</p>
                    <p className="text-sm break-all text-muted-foreground">
                      to <span className="font-mono text-foreground">{d.handler}</span>
                      {d.restaurantName ? ` · ${d.restaurantName}` : ""}
                    </p>
                  </div>
                  <ReplayButton id={d.id} label={`Replay ${d.eventType} to ${d.handler}`} />
                </div>
                {d.lastError ? (
                  <p className="mt-3 rounded-xl bg-muted px-3 py-2 font-mono text-xs break-all">{d.lastError}</p>
                ) : null}
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-foreground sm:grid-cols-4">
                  <div>
                    <dt className="inline">Attempts </dt>
                    <dd className="inline font-mono text-foreground tabular-nums">{d.attempts}</dd>
                  </div>
                  <div>
                    <dt className="inline">Event </dt>
                    <dd className="inline text-foreground">{when.format(new Date(d.occurredAt))}</dd>
                  </div>
                  {d.lastAttemptAt ? (
                    <div>
                      <dt className="inline">Last try </dt>
                      <dd className="inline text-foreground">{when.format(new Date(d.lastAttemptAt))}</dd>
                    </div>
                  ) : null}
                  {d.status === "failed" ? (
                    <div>
                      <dt className="inline">Next try </dt>
                      <dd className="inline text-foreground">{when.format(new Date(d.nextAttemptAt))}</dd>
                    </div>
                  ) : null}
                </dl>
              </li>
            ))}
          </ul>
        </>
      )}

      {pages > 1 ? (
        <nav aria-label="Pagination" className="mt-6 flex items-center justify-between gap-2">
          {filter.page > 1 ? (
            <Button asChild variant="outline" className="h-11 bg-white">
              <Link href={href(filter.status, filter.page - 1)}>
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
              <Link href={href(filter.status, filter.page + 1)}>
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
