import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import {
  CheckCheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  InboxIcon,
  MailIcon,
  MessageSquareTextIcon,
  SearchIcon,
  StarIcon,
  XIcon,
} from "lucide-react"
import { cn } from "cn"
import { EmptyState, ForbiddenState, NoRestaurantState, PageHeader, PageSkeleton } from "@/components/dashboard/page-states"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { FeedbackCard } from "@/features/feedback/components/feedback-card"
import { FEEDBACK_PAGE_SIZE, getFeedbackPage, getFeedbackSummary } from "@/features/feedback/queries"
import { feedbackFilterSchema, type FeedbackFilter } from "@/features/feedback/schemas"
import { getRestaurantAccess } from "@/features/restaurants/context"

export const metadata: Metadata = { title: "Feedback" }

export default function FeedbackInboxPage({ searchParams }: PageProps<"/dashboard/feedback">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Inbox searchParams={searchParams} />
    </Suspense>
  )
}

function hrefFor(filter: FeedbackFilter, patch: Partial<FeedbackFilter>) {
  const next = { ...filter, page: 1, ...patch }
  const params = new URLSearchParams()
  if (next.status !== "new") params.set("status", next.status)
  if (next.rating !== "all") params.set("rating", next.rating)
  if (next.sort !== "newest") params.set("sort", next.sort)
  if (next.page > 1) params.set("page", String(next.page))
  if (next.q) params.set("q", next.q)
  const qs = params.toString()
  return qs ? `/dashboard/feedback?${qs}` : "/dashboard/feedback"
}

/** Five stars with the average filled proportionally (decorative; the number is the label). */
function Stars({ value }: { value: number }) {
  return (
    <span aria-hidden className="relative mt-1.5 inline-flex">
      <span className="flex gap-0.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <StarIcon key={i} className="size-4 fill-muted stroke-black/15" />
        ))}
      </span>
      <span className="absolute inset-y-0 left-0 flex gap-0.5 overflow-hidden" style={{ width: `${(value / 5) * 100}%` }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <StarIcon key={i} className="size-4 shrink-0 fill-amber-400 stroke-amber-500" />
        ))}
      </span>
    </span>
  )
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      // Filters keep the reader's scroll position.
      scroll={false}
      aria-current={active ? "true" : undefined}
      className={cn(
        "inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-medium whitespace-nowrap",
        active ? "border-brand-black bg-brand-black text-white" : "bg-white hover:bg-muted",
      )}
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
  const [{ entries, total }, summary] = await Promise.all([
    getFeedbackPage(restaurant.id, filter, { includeContact: !readOnly }),
    getFeedbackSummary(restaurant.id),
  ])
  const pages = Math.max(1, Math.ceil(total / FEEDBACK_PAGE_SIZE))
  const live = restaurant.status === "active" && restaurant.isPublished

  return (
    <>
      <PageHeader
        title="Feedback"
        description={
          readOnly
            ? "Private messages from your guests. Read-only for staff."
            : "Private messages from your guests. Never published."
        }
        actions={
          live ? (
            <Button asChild variant="outline" className="min-h-11 bg-white">
              <Link href={`/feedback/${restaurant.slug}`} target="_blank" rel="noopener">
                Feedback form <ExternalLinkIcon aria-hidden />
              </Link>
            </Button>
          ) : null
        }
      />

      <section aria-label="Summary" className="mb-6 grid gap-3 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card className="gap-0">
          <CardContent className="grid gap-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
            <div>
              <p className="text-sm text-muted-foreground">Average rating · 30 days</p>
              <p className="mt-1 flex items-baseline gap-1.5">
                <span className="font-heading text-h1 font-bold tabular-nums">
                  {summary.last30Average === null ? "—" : summary.last30Average.toFixed(1)}
                </span>
                <span className="text-sm text-muted-foreground">/ 5</span>
              </p>
              <Stars value={summary.last30Average ?? 0} />
              <p className="mt-1.5 text-xs text-muted-foreground">
                From {summary.last30Count} {summary.last30Count === 1 ? "guest" : "guests"}
              </p>
            </div>
            <ul className="space-y-1.5" aria-label="Ratings breakdown, last 30 days">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = summary.distribution[star - 1] ?? 0
                const pct = summary.last30Count ? Math.round((count / summary.last30Count) * 100) : 0
                return (
                  <li key={star}>
                    <Link
                      href={hrefFor(filter, { status: "all", rating: star >= 4 ? "high" : star === 3 ? "mid" : "low" })}
                      scroll={false}
                      className="group grid min-h-11 grid-cols-[2.25rem_minmax(0,1fr)_2rem] items-center gap-2 rounded-md text-xs"
                      aria-label={`${star} stars: ${count} ${count === 1 ? "guest" : "guests"}`}
                    >
                      <span className="inline-flex items-center gap-0.5 font-medium tabular-nums">
                        {star} <StarIcon className="size-3 fill-amber-400 stroke-amber-500" aria-hidden />
                      </span>
                      <span className="h-2 overflow-hidden rounded-full bg-muted">
                        <span
                          className={cn(
                            "block h-full rounded-full group-hover:opacity-80",
                            star >= 4 ? "bg-brand-lime-strong" : star === 3 ? "bg-amber-400" : "bg-red-400",
                          )}
                          style={{ width: `${pct}%` }}
                        />
                      </span>
                      <span className="text-right text-muted-foreground tabular-nums">{count}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </CardContent>
        </Card>
        <div className="grid grid-cols-2 gap-3">
          <Link
            href={hrefFor(filter, { status: "new", rating: "all" })}
            scroll={false}
            className={cn(
              "pressable flex flex-col justify-between rounded-xl p-5 ring-1",
              summary.unread ? "bg-brand-lime ring-brand-lime-strong/40" : "bg-white ring-black/[0.05] hover:bg-muted/40",
            )}
          >
            <MailIcon className="size-5" aria-hidden />
            <span className="mt-6">
              <span className="block font-heading text-h1 font-bold tabular-nums">{summary.unread}</span>
              <span className={cn("text-sm", summary.unread ? "text-brand-black/70" : "text-muted-foreground")}>New to read</span>
            </span>
          </Link>
          <div className="flex flex-col justify-between rounded-xl bg-white p-5 ring-1 ring-black/[0.05]">
            <MessageSquareTextIcon className="size-5" aria-hidden />
            <span className="mt-6">
              <span className="block font-heading text-h1 font-bold tabular-nums">{summary.last30Count}</span>
              <span className="text-sm text-muted-foreground">Last 30 days</span>
            </span>
          </div>
        </div>
      </section>

      <div className="mb-6 space-y-3">
        {/* Plain GET form: works without JS; keeps the other filters. */}
        <form role="search" action="/dashboard/feedback" className="relative max-w-md">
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
            className="h-11 rounded-xl bg-white pr-12 pl-8"
          />
          {filter.status !== "new" ? <input type="hidden" name="status" value={filter.status} /> : null}
          {filter.rating !== "all" ? <input type="hidden" name="rating" value={filter.rating} /> : null}
          {filter.sort !== "newest" ? <input type="hidden" name="sort" value={filter.sort} /> : null}
          {filter.q ? (
            <Link
              href={hrefFor(filter, { q: "" })}
              scroll={false}
              aria-label="Clear search"
              className="absolute top-1/2 right-1 grid size-9 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted"
            >
              <XIcon className="size-4" aria-hidden />
            </Link>
          ) : null}
        </form>
        <nav aria-label="Filter by status" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          <Chip href={hrefFor(filter, { status: "new" })} active={filter.status === "new"}>
            New
            {summary.unread ? (
              <span
                className={cn(
                  "ml-1.5 rounded-full px-1.5 text-xs font-bold tabular-nums",
                  filter.status === "new" ? "bg-brand-lime text-brand-black" : "bg-brand-black text-white",
                )}
              >
                {summary.unread}
              </span>
            ) : null}
          </Chip>
          <Chip href={hrefFor(filter, { status: "reviewed" })} active={filter.status === "reviewed"}>
            Reviewed
          </Chip>
          <Chip href={hrefFor(filter, { status: "archived" })} active={filter.status === "archived"}>
            Archived
          </Chip>
          <Chip href={hrefFor(filter, { status: "all" })} active={filter.status === "all"}>
            All
          </Chip>
        </nav>
        <nav aria-label="Filter by rating and sort" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          <Chip href={hrefFor(filter, { rating: "all" })} active={filter.rating === "all"}>
            Any rating
          </Chip>
          <Chip href={hrefFor(filter, { rating: "low" })} active={filter.rating === "low"}>
            <span className="inline-flex items-center gap-1">
              1–2 <StarIcon className="size-3.5 fill-current" aria-label="stars" />
            </span>
          </Chip>
          <Chip href={hrefFor(filter, { rating: "mid" })} active={filter.rating === "mid"}>
            <span className="inline-flex items-center gap-1">
              3 <StarIcon className="size-3.5 fill-current" aria-label="stars" />
            </span>
          </Chip>
          <Chip href={hrefFor(filter, { rating: "high" })} active={filter.rating === "high"}>
            <span className="inline-flex items-center gap-1">
              4–5 <StarIcon className="size-3.5 fill-current" aria-label="stars" />
            </span>
          </Chip>
          <span className="mx-1 w-px shrink-0 bg-border" aria-hidden />
          <Chip href={hrefFor(filter, { sort: "newest" })} active={filter.sort === "newest"}>
            Newest
          </Chip>
          <Chip href={hrefFor(filter, { sort: "oldest" })} active={filter.sort === "oldest"}>
            Oldest
          </Chip>
          <Chip href={hrefFor(filter, { sort: "lowest" })} active={filter.sort === "lowest"}>
            Lowest first
          </Chip>
        </nav>
      </div>

      {entries.length === 0 ? (
        <EmptyState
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
              ? "When guests send feedback from your page, it appears here. Only you and your team can see it."
              : filter.status === "new" && filter.rating === "all" && !filter.q
                ? "No new feedback to read. Earlier messages are under Reviewed and All."
                : "Try another filter or clear your search."
          }
          action={
            filter.status === "new" && filter.rating === "all" && !filter.q ? (
              <Button asChild variant="outline" className="min-h-11 bg-white">
                <Link href={hrefFor(filter, { status: "all" })} scroll={false}>
                  See all feedback
                </Link>
              </Button>
            ) : (
              <Button asChild variant="outline" className="min-h-11 bg-white">
                <Link href="/dashboard/feedback">Clear filters</Link>
              </Button>
            )
          }
        />
      ) : (
        <ul className="space-y-3">
          {entries.map((entry) => (
            <li key={entry.id}>
              <FeedbackCard restaurantId={restaurant.id} entry={entry} readOnly={readOnly} />
            </li>
          ))}
        </ul>
      )}

      {pages > 1 ? (
        <nav aria-label="Pagination" className="mt-6 flex items-center justify-between gap-2">
          {filter.page > 1 ? (
            <Button asChild variant="outline" className="min-h-11 bg-white">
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
            <Button asChild variant="outline" className="min-h-11 bg-white">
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
