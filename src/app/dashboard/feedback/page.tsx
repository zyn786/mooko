import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import {
  CheckCheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  DownloadIcon,
  ExternalLinkIcon,
  InboxIcon,
  MailIcon,
  MessageSquareTextIcon,
  QrCodeIcon,
  SearchIcon,
  StarIcon,
  XIcon,
} from "lucide-react"
import { cn } from "cn"
import { EmptyState, ForbiddenState, NoRestaurantState, PageHeader } from "@/components/dashboard/page-states"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { SEGMENTED_TRACK, segmentClass } from "@/components/ui/segmented"
import { FeedbackCard } from "@/features/feedback/components/feedback-card"
import { FilterMenu } from "@/features/feedback/components/filter-menu"
import { MarkAllReviewed } from "@/features/feedback/components/mark-all-reviewed"
import {
  FEEDBACK_EXPORT_MAX_ROWS,
  FEEDBACK_PAGE_SIZE,
  getFeedbackPage,
  getFeedbackSummary,
} from "@/features/feedback/queries"
import { feedbackFilterSchema, type FeedbackFilter } from "@/features/feedback/schemas"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { getEntitlement } from "@/lib/subscriptions/entitlement"
import { FeedbackSkeleton } from "@/components/dashboard/page-skeletons"

export const metadata: Metadata = { title: "Feedback" }

export default function FeedbackInboxPage({ searchParams }: PageProps<"/dashboard/feedback">) {
  return (
    <Suspense fallback={<FeedbackSkeleton />}>
      <Inbox searchParams={searchParams} />
    </Suspense>
  )
}

/** Filters as query params, defaults left out. */
function filterParams(filter: FeedbackFilter) {
  const params = new URLSearchParams()
  if (filter.status !== "new") params.set("status", filter.status)
  if (filter.rating !== "all") params.set("rating", filter.rating)
  if (filter.sort !== "newest") params.set("sort", filter.sort)
  if (filter.page > 1) params.set("page", String(filter.page))
  if (filter.q) params.set("q", filter.q)
  return params.toString()
}

function hrefFor(filter: FeedbackFilter, patch: Partial<FeedbackFilter>) {
  const qs = filterParams({ ...filter, page: 1, ...patch })
  return qs ? `/dashboard/feedback?${qs}` : "/dashboard/feedback"
}

/** The CSV route takes the same filters and returns every page. */
function exportHref(filter: FeedbackFilter) {
  const qs = filterParams({ ...filter, page: 1 })
  return qs ? `/api/feedback/export?${qs}` : "/api/feedback/export"
}

/** Five stars with the average filled proportionally (decorative; the number is the label). */
function Stars({ value }: { value: number }) {
  return (
    <span aria-hidden className="relative mt-2 inline-flex">
      <span className="flex gap-0.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <StarIcon key={i} className="size-4 fill-white/15 stroke-white/20" />
        ))}
      </span>
      <span className="absolute inset-y-0 left-0 flex gap-0.5 overflow-hidden" style={{ width: `${(value / 5) * 100}%` }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <StarIcon key={i} className="size-4 shrink-0 fill-brand-lime stroke-brand-lime" />
        ))}
      </span>
    </span>
  )
}

/** One option in a segmented control (muted track, black active pill). Links keep filters in the URL. */
function Segment({
  href,
  active,
  label,
  children,
}: {
  href: string
  active: boolean
  label?: string
  children: React.ReactNode
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      aria-label={label}
      className={segmentClass(active, "gap-1 px-1 min-[360px]:gap-1.5 min-[360px]:px-2.5 lg:flex-none")}
    >
      {children}
    </Link>
  )
}
async function Inbox({ searchParams }: Pick<PageProps<"/dashboard/feedback">, "searchParams">) {
  const access = await getRestaurantAccess(["owner", "manager", "staff"])
  if (access.kind === "no-restaurant") return <NoRestaurantState isAdmin={access.ctx.isAdmin} />
  if (access.kind === "forbidden") return <ForbiddenState />
  // Staff read feedback; only owners/managers triage it (also enforced by RLS).
  const readOnly = access.active.role === "staff"

  const filter = feedbackFilterSchema.parse(await searchParams)
  const restaurant = access.active.restaurant
  const [{ entries, total }, summary, entitlement] = await Promise.all([
    getFeedbackPage(restaurant.id, filter, { includeContact: !readOnly }),
    getFeedbackSummary(restaurant.id),
    getEntitlement(restaurant.id),
  ])
  const pages = Math.max(1, Math.ceil(total / FEEDBACK_PAGE_SIZE))
  // Same rule guests hit (see the dashboard home): otherwise the form opens "temporarily unavailable".
  const live = restaurant.status === "active" && restaurant.isPublished && entitlement === "active"
  // Owners/managers only: the file holds guest names, phones and emails.
  const canExport = !readOnly && total > 0

  return (
    <>
      <PageHeader
        title="Feedback"
        description={
          readOnly
            ? "Private messages from your guests. Read-only for staff."
            : "Private messages from your guests. Never published."
        }
        actionsClassName="max-sm:[&>*]:h-12 max-sm:[&>*]:flex-1 max-sm:[&>*]:text-sm"
        actions={
          live || canExport || (!readOnly && summary.unread > 0) ? (
            <>
              {!readOnly && summary.unread > 0 ? (
                <MarkAllReviewed restaurantId={restaurant.id} count={summary.unread} />
              ) : null}
              {canExport ? (
                <Button asChild variant="outline" className="h-11 bg-white">
                  {/* The list as filtered, every page; a plain download link (no JS needed). */}
                  <a href={exportHref(filter)} download>
                    <DownloadIcon aria-hidden />
                    {total > FEEDBACK_EXPORT_MAX_ROWS
                      ? `Download CSV (first ${FEEDBACK_EXPORT_MAX_ROWS.toLocaleString("en-US")})`
                      : "Download CSV"}
                    <span className="sr-only">
                      {" "}
                      ({total} {total === 1 ? "message" : "messages"} with guest contact details)
                    </span>
                  </a>
                </Button>
              ) : null}
              {live ? (
                <Button asChild variant="outline" className="h-11 bg-white">
                  <Link href={`/feedback/${restaurant.slug}`} target="_blank" rel="noopener">
                    Feedback form <ExternalLinkIcon aria-hidden />
                  </Link>
                </Button>
              ) : null}
            </>
          ) : null
        }
      />

      <section aria-label="Summary" className="rise mb-5 [--i:1]">
        <Card className="gap-0 border-0 bg-brand-black py-0 text-white ring-0">
          <CardContent className="grid gap-5 p-4 sm:p-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-8">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-4 sm:gap-x-8">
              <div className="min-w-24 shrink-0 text-center">
                <p className="font-heading text-5xl leading-none font-extrabold tracking-tight text-brand-lime tabular-nums">
                  {summary.last30Average === null ? "—" : summary.last30Average.toFixed(1)}
                </p>
                <Stars value={summary.last30Average ?? 0} />
                <p className="mt-1 text-xs text-white/60">
                  {summary.last30Count} {summary.last30Count === 1 ? "rating" : "ratings"} · 30 days
                </p>
              </div>
              <ul className="min-w-[min(100%,11rem)] flex-1 space-y-1.5" aria-label="Ratings breakdown, last 30 days">
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = summary.distribution[star - 1] ?? 0
                  const pct = summary.last30Count ? Math.round((count / summary.last30Count) * 100) : 0
                  return (
                    <li
                      key={star}
                      className="grid grid-cols-[1.75rem_minmax(0,1fr)_2.75rem] items-center gap-2.5 text-xs"
                      aria-label={`${star} stars: ${count} ${count === 1 ? "guest" : "guests"}`}
                    >
                      <span className="inline-flex items-center gap-0.5 font-semibold tabular-nums">
                        {star} <StarIcon className="size-3 fill-brand-lime stroke-brand-lime" aria-hidden />
                      </span>
                      <span className="h-2.5 overflow-hidden rounded-full bg-white/10" aria-hidden>
                        <span
                          className={cn("block h-full rounded-full", star >= 3 ? "bg-brand-lime" : "bg-white/70")}
                          style={{ width: `${pct}%` }}
                        />
                      </span>
                      <span className="text-right text-white/60 tabular-nums" aria-hidden>
                        {pct}%
                      </span>
                    </li>
                  )
                })}
              </ul>
            </div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))] gap-2 md:w-80 md:border-l md:border-white/15 md:pl-8">
              <Link
                href={hrefFor(filter, { status: "new", rating: "all" })}
                className={cn(
                  "pressable flex flex-col justify-between gap-3 rounded-xl p-3.5 max-sm:flex-row max-sm:items-center max-sm:justify-start max-sm:gap-3 max-sm:p-3",
                  summary.unread ? "bg-brand-lime text-brand-black" : "bg-white/10 hover:bg-white/15",
                )}
              >
                <MailIcon className="size-4" aria-hidden />
                <span>
                  <span className="block font-heading text-2xl leading-none font-extrabold tabular-nums">{summary.unread}</span>
                  <span className={cn("mt-1 block text-xs", summary.unread ? "text-brand-black/70" : "text-white/60")}>
                    New to read
                  </span>
                </span>
              </Link>
              <div className="flex flex-col justify-between gap-3 rounded-xl bg-white p-3.5 text-brand-black max-sm:flex-row max-sm:items-center max-sm:justify-start max-sm:gap-3 max-sm:p-3">
                <MessageSquareTextIcon className="size-4" aria-hidden />
                <span>
                  <span className="block font-heading text-2xl leading-none font-extrabold tabular-nums">
                    {summary.last30Count}
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">Last 30 days</span>
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      <div className="rise mb-5 flex flex-wrap items-center gap-2 rounded-2xl bg-white p-2 border max-sm:gap-2.5 max-sm:p-2.5 [--i:2]">
        <nav aria-label="Filter by status" className={cn(SEGMENTED_TRACK, "basis-full gap-0.5 min-[360px]:gap-1 lg:basis-auto")}>
          <Segment href={hrefFor(filter, { status: "new" })} active={filter.status === "new"}>
            New
            {summary.unread ? (
              <span className="rounded-full bg-brand-black px-1.5 text-xs font-bold text-white tabular-nums">
                {summary.unread}
              </span>
            ) : null}
          </Segment>
          <Segment href={hrefFor(filter, { status: "reviewed" })} active={filter.status === "reviewed"}>
            Reviewed
          </Segment>
          <Segment href={hrefFor(filter, { status: "archived" })} active={filter.status === "archived"}>
            Archived
          </Segment>
          <Segment href={hrefFor(filter, { status: "all" })} active={filter.status === "all"}>
            All
          </Segment>
        </nav>
        <FilterMenu
          label="Rating"
          options={(
            [
              ["all", "All"],
              ["low", "1–2 ★"],
              ["mid", "3 ★"],
              ["high", "4–5 ★"],
            ] as const
          ).map(([value, text]) => ({ href: hrefFor(filter, { rating: value }), label: text, active: filter.rating === value }))}
        />
        <FilterMenu
          label="Sort"
          options={(
            [
              ["newest", "Newest"],
              ["oldest", "Oldest"],
              ["lowest", "Lowest rating"],
            ] as const
          ).map(([value, text]) => ({ href: hrefFor(filter, { sort: value }), label: text, active: filter.sort === value }))}
        />{" "}
        {/* Plain GET form: works without JS; keeps the other filters. */}
        <form role="search" action="/dashboard/feedback" className="relative min-w-0 flex-1 basis-full sm:basis-48">
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            name="q"
            defaultValue={filter.q}
            placeholder="Search comments"
            aria-label="Search comments"
            maxLength={80}
            className="h-12 rounded-xl bg-muted/40 pr-11 pl-9 max-sm:h-11 sm:h-11"
          />
          {filter.status !== "new" ? <input type="hidden" name="status" value={filter.status} /> : null}
          {filter.rating !== "all" ? <input type="hidden" name="rating" value={filter.rating} /> : null}
          {filter.sort !== "newest" ? <input type="hidden" name="sort" value={filter.sort} /> : null}
          {filter.q ? (
            <Link
              href={hrefFor(filter, { q: "" })}
              aria-label="Clear search"
              className="absolute top-1/2 right-1 grid size-9 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted"
            >
              <XIcon className="size-4" aria-hidden />
            </Link>
          ) : null}
        </form>
      </div>

      {entries.length === 0 ? (
        <EmptyState
          compactOnPhone
          icon={
            filter.status === "new" && filter.rating === "all" && !filter.q ? (
              <CheckCheckIcon className="size-5" aria-hidden />
            ) : (
              <InboxIcon className="size-5" aria-hidden />
            )
          }
          title={
            filter.q
              ? `No comments match "${filter.q}"`
              : filter.status === "new" && filter.rating === "all"
                ? "You're all caught up"
                : "No feedback here"
          }
          body={
            summary.last30Count === 0 && filter.status === "new"
              ? "When guests send feedback from your page, it appears here. Only you and your team can see it. Put the feedback QR on tables to get more."
              : filter.status === "new" && filter.rating === "all" && !filter.q
                ? "No new feedback to read. Earlier messages are under Reviewed. More guests reply when the QR code is on the table."
                : "Try another filter or clear your search."
          }
          action={
            filter.status === "new" && filter.rating === "all" && !filter.q ? (
              <div className="flex flex-wrap justify-center gap-2 max-sm:w-full max-sm:flex-col max-sm:[&>*]:w-full">
                {summary.last30Count > 0 ? (
                  <Button asChild className="h-11 max-sm:text-sm">
                    <Link href={hrefFor(filter, { status: "reviewed" })}>See reviewed feedback</Link>
                  </Button>
                ) : null}
                {readOnly ? null : (
                  <Button asChild variant="outline" className="h-11 bg-white max-sm:text-sm">
                    <Link href="/dashboard/qr">
                      <QrCodeIcon aria-hidden /> Get more feedback
                    </Link>
                  </Button>
                )}
              </div>
            ) : (
              <Button asChild variant="outline" className="h-11 bg-white max-sm:text-sm">
                <Link href="/dashboard/feedback">Clear filters</Link>
              </Button>
            )
          }
        />
      ) : (
        // Phones: one white grouped card with inset hairlines between rows, like the guest menu.
        // From sm: separate cards, as before.
        <ul className="space-y-2 max-sm:space-y-0 max-sm:overflow-hidden max-sm:rounded-2xl max-sm:border max-sm:bg-white">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="relative max-sm:not-first:before:absolute max-sm:not-first:before:top-0 max-sm:not-first:before:right-0 max-sm:not-first:before:left-4 max-sm:not-first:before:z-10 max-sm:not-first:before:h-px max-sm:not-first:before:bg-border"
            >
              <FeedbackCard restaurantId={restaurant.id} restaurantName={restaurant.name} entry={entry} readOnly={readOnly} />
            </li>
          ))}
        </ul>
      )}

      {pages > 1 ? (
        <nav aria-label="Pagination" className="mt-6 flex items-center justify-between gap-2">
          {filter.page > 1 ? (
            <Button asChild variant="outline" className="h-11 bg-white">
              <Link href={hrefFor(filter, { page: filter.page - 1 })}>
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
              <Link href={hrefFor(filter, { page: filter.page + 1 })}>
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
