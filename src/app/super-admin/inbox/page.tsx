import type { Metadata } from "next"
import { AdminSectionHeader } from "@/features/super-admin/components/section-header"
import Link from "next/link"
import { Suspense } from "react"
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  InboxIcon,
  MailIcon,
  MapPinIcon,
  MessageCircleIcon,
  PhoneIcon,
  StoreIcon,
} from "lucide-react"
import { z } from "zod"
import { cn } from "cn"
import { EmptyState } from "@/components/dashboard/page-states"
import { Button } from "@/components/ui/button"
import { ContactStatusButton } from "@/features/super-admin/components/contact-actions"
import { getAdminGate } from "@/features/super-admin/guard"
import { ADMIN_PAGE_SIZE, countContactRequests, listContactRequests } from "@/features/super-admin/queries"
import { formatPhoneForDisplay } from "@/lib/phone"
import { AdminCardListSkeleton } from "@/components/dashboard/page-skeletons"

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

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? "?").slice(0, 2)
  return letters.toUpperCase()
}

export default function InboxPage({ searchParams }: PageProps<"/super-admin/inbox">) {
  return (
    <Suspense fallback={<AdminCardListSkeleton tall />}>
      <Inbox searchParams={searchParams} />
    </Suspense>
  )
}

async function Inbox({ searchParams }: Pick<PageProps<"/super-admin/inbox">, "searchParams">) {
  const gate = await getAdminGate()
  if (gate.kind !== "ok") return null
  const filter = filterSchema.parse(await searchParams)
  const [{ rows, total }, counts] = await Promise.all([listContactRequests(filter), countContactRequests()])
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
      <AdminSectionHeader
        section="overview"
        description={
          counts.new > 0
            ? `${counts.new} new ${counts.new === 1 ? "message" : "messages"} from the website contact form.`
            : "Messages from the website contact form. You're all caught up."
        }
      />
      <nav aria-label="Filter by status" className="no-scrollbar -mx-1 mb-6 flex gap-2 overflow-x-auto px-1">
        {(["new", "handled", "all"] as const).map((s) => {
          const active = filter.status === s
          return (
            <Link
              key={s}
              href={href({ status: s })}
              aria-current={active ? "true" : undefined}
              className={cn(
                "pressable inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full pr-2 pl-4 text-sm font-semibold capitalize",
                active ? "bg-brand-black text-white" : "bg-white text-muted-foreground border",
              )}
            >
              {s}
              <span
                className={cn(
                  "min-w-6 rounded-full px-1.5 py-0.5 text-center text-xs tabular-nums",
                  active
                    ? "bg-white/15 text-white"
                    : s === "new" && counts.new > 0
                      ? "bg-brand-lime text-brand-black"
                      : "bg-muted",
                )}
              >
                {counts[s].toLocaleString("en-PK")}
              </span>
            </Link>
          )
        })}
      </nav>

      {rows.length === 0 ? (
        <EmptyState
          icon={<InboxIcon className="size-5" aria-hidden />}
          title={filter.status === "new" ? "Inbox zero" : "Nothing here"}
          body="Messages sent from the contact page appear here."
        />
      ) : (
        <ul className="space-y-3">
          {rows.map((c) => {
            const isNew = c.status === "new"
            const waDigits = c.phone?.replace(/\D/g, "")
            const replySubject = encodeURIComponent(
              c.restaurantName ? `Re: Mooko for ${c.restaurantName}` : "Re: your message to Mooko",
            )
            return (
              <li
                key={c.id}
                className={cn(
                  "relative overflow-hidden rounded-2xl bg-white p-5 shadow-[0_1px_2px_rgb(0_0_0/0.04)] ring-1 sm:p-6",
                  isNew ? "ring-black/[0.1]" : "ring-black/[0.05]",
                )}
              >
                {isNew ? <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-brand-lime" /> : null}
                <div className="flex items-start gap-3">
                  <span
                    aria-hidden
                    className={cn(
                      "grid size-11 shrink-0 place-items-center rounded-full font-heading text-sm font-bold",
                      isNew ? "bg-brand-black text-brand-lime" : "bg-muted text-muted-foreground",
                    )}
                  >
                    {initials(c.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                      <p className="truncate font-semibold">
                        {c.name}
                        {isNew ? <span className="sr-only"> (new)</span> : null}
                      </p>
                      <time className="shrink-0 text-xs text-muted-foreground" dateTime={c.createdAt}>
                        {dateFmt.format(new Date(c.createdAt))}
                      </time>
                    </div>
                    <p className="truncate text-sm text-muted-foreground">{c.email}</p>
                    {c.restaurantName || c.city ? (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {c.restaurantName ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                            <StoreIcon className="size-3" aria-hidden /> {c.restaurantName}
                          </span>
                        ) : null}
                        {c.city ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                            <MapPinIcon className="size-3" aria-hidden /> {c.city}
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </div>

                <blockquote className="mt-4 border-l-2 border-black/10 pl-4 text-[0.9375rem] leading-relaxed whitespace-pre-line break-words">
                  {c.message}
                </blockquote>

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t pt-4">
                  <Button asChild variant="outline" className="h-11 bg-white">
                    <a href={`mailto:${c.email}?subject=${replySubject}`}>
                      <MailIcon aria-hidden /> Reply by email
                    </a>
                  </Button>
                  {c.phone && waDigits ? (
                    <>
                      <Button asChild variant="outline" className="h-11 bg-white">
                        <a href={`https://wa.me/${waDigits}`} target="_blank" rel="noopener noreferrer">
                          <MessageCircleIcon aria-hidden /> WhatsApp
                          <span className="sr-only"> (opens WhatsApp)</span>
                        </a>
                      </Button>
                      <Button asChild variant="ghost" className="h-11">
                        <a href={`tel:${c.phone}`}>
                          <PhoneIcon aria-hidden /> {formatPhoneForDisplay(c.phone)}
                        </a>
                      </Button>
                    </>
                  ) : null}
                  <span className="ml-auto">
                    <ContactStatusButton id={c.id} status={c.status} />
                  </span>
                </div>
              </li>
            )
          })}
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
