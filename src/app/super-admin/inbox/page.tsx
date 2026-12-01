import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { ChevronLeftIcon, ChevronRightIcon, InboxIcon, MailIcon, PhoneIcon } from "lucide-react"
import { z } from "zod"
import { cn } from "cn"
import { EmptyState, PageHeader, PageSkeleton } from "@/components/dashboard/page-states"
import { Button } from "@/components/ui/button"
import { ContactStatusButton } from "@/features/super-admin/components/contact-actions"
import { getAdminGate } from "@/features/super-admin/guard"
import { ADMIN_PAGE_SIZE, listContactRequests } from "@/features/super-admin/queries"
import { formatPhoneForDisplay } from "@/lib/phone"

export const metadata: Metadata = { title: "Inbox" }

const filterSchema = z.object({
  status: z.enum(["new", "handled", "all"]).catch("new"),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
})
const dateFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Karachi",
})

export default function InboxPage({ searchParams }: PageProps<"/super-admin/inbox">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Inbox searchParams={searchParams} />
    </Suspense>
  )
}

async function Inbox({ searchParams }: Pick<PageProps<"/super-admin/inbox">, "searchParams">) {
  const gate = await getAdminGate()
  if (gate.kind !== "ok") return null
  const filter = filterSchema.parse(await searchParams)
  const { rows, total } = await listContactRequests(filter)
  const pages = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE))
  const href = (patch: Partial<typeof filter>) => {
    const next = { ...filter, page: 1, ...patch }
    const p = new URLSearchParams()
    if (next.status !== "new") p.set("status", next.status)
    if (next.page > 1) p.set("page", String(next.page))
    return `/super-admin/inbox${p.size ? `?${p}` : ""}`
  }

  return (
    <>
      <PageHeader title="Inbox" description="Messages from the website contact form." />
      <nav aria-label="Filter by status" className="no-scrollbar -mx-1 mb-6 flex gap-2 overflow-x-auto px-1">
        {(["new", "handled", "all"] as const).map((s) => (
          <Link
            key={s}
            href={href({ status: s })}
            aria-current={filter.status === s ? "true" : undefined}
            className={cn(
              "pressable inline-flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm font-semibold capitalize",
              filter.status === s ? "bg-brand-black text-white" : "bg-white text-muted-foreground ring-1 ring-black/[0.06]",
            )}
          >
            {s}
          </Link>
        ))}
      </nav>

      {rows.length === 0 ? (
        <EmptyState
          icon={<InboxIcon className="size-5" aria-hidden />}
          title={filter.status === "new" ? "Inbox zero" : "Nothing here"}
          body="Messages sent from the contact page appear here."
        />
      ) : (
        <ul className="space-y-3">
          {rows.map((c) => (
            <li key={c.id} className="rounded-2xl bg-white p-5 shadow-[0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-black/[0.05]">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold">
                    {c.name}
                    {c.restaurantName ? <span className="text-muted-foreground"> · {c.restaurantName}</span> : null}
                    {c.city ? <span className="text-muted-foreground"> · {c.city}</span> : null}
                  </p>
                  <time className="text-xs text-muted-foreground" dateTime={c.createdAt}>
                    {dateFmt.format(new Date(c.createdAt))}
                  </time>
                </div>
                <ContactStatusButton id={c.id} status={c.status} />
              </div>
              <p className="mt-3 rounded-xl bg-muted/60 p-3 text-sm whitespace-pre-line break-words">{c.message}</p>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                <a href={`mailto:${c.email}`} className="inline-flex min-h-9 items-center gap-1.5 break-all underline-offset-4 hover:underline">
                  <MailIcon className="size-4 text-muted-foreground" aria-hidden /> {c.email}
                </a>
                {c.phone ? (
                  <a href={`tel:${c.phone}`} className="inline-flex min-h-9 items-center gap-1.5 underline-offset-4 hover:underline">
                    <PhoneIcon className="size-4 text-muted-foreground" aria-hidden /> {formatPhoneForDisplay(c.phone)}
                  </a>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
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
