import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { ChevronLeftIcon, ChevronRightIcon, ExternalLinkIcon, InboxIcon, SearchIcon, XIcon } from "lucide-react"
import { cn } from "cn"
import {
  EmptyState,
  ForbiddenState,
  NoRestaurantState,
  PageHeader,
  PageSkeleton,
} from "@/components/dashboard/page-states"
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

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={cn(
        "inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-medium whitespace-nowrap",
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
            <Button asChild variant="outline" className="h-11 bg-white">
              <Link href={`/feedback/${restaurant.slug}`} target="_blank" rel="noopener">
                Feedback form <ExternalLinkIcon aria-hidden />
              </Link>
            </Button>
          ) : null
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Card>
          <CardContent>
            <p className="text-sm text-muted-foreground">New</p>
            <p className="font-heading text-2xl font-bold">{summary.unread}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <p className="text-sm text-muted-foreground">Last 30 days</p>
            <p className="font-heading text-2xl font-bold">{summary.last30Count}</p>
          </CardContent>
        </Card>
        <Card className="col-span-2 sm:col-span-1">
          <CardContent>
            <p className="text-sm text-muted-foreground">Average rating (30 days)</p>
            <p className="font-heading text-2xl font-bold">
              {summary.last30Average === null ? "—" : `${summary.last30Average.toFixed(1)} / 5`}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="mb-6 space-y-3">
        {/* Plain GET form: works without JS; keeps the other filters. */}
        <form role="search" action="/dashboard/feedback" className="relative max-w-md">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            name="q"
            defaultValue={filter.q}
            placeholder="Search comments"
            aria-label="Search comments"
            maxLength={80}
            className="h-11 rounded-xl bg-white pr-11 pl-9"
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
        <nav aria-label="Filter by status" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          <Chip href={hrefFor(filter, { status: "new" })} active={filter.status === "new"}>New</Chip>
          <Chip href={hrefFor(filter, { status: "reviewed" })} active={filter.status === "reviewed"}>Reviewed</Chip>
          <Chip href={hrefFor(filter, { status: "archived" })} active={filter.status === "archived"}>Archived</Chip>
          <Chip href={hrefFor(filter, { status: "all" })} active={filter.status === "all"}>All</Chip>
        </nav>
        <nav aria-label="Filter by rating and sort" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          <Chip href={hrefFor(filter, { rating: "all" })} active={filter.rating === "all"}>Any rating</Chip>
          <Chip href={hrefFor(filter, { rating: "low" })} active={filter.rating === "low"}>1–2 ★</Chip>
          <Chip href={hrefFor(filter, { rating: "mid" })} active={filter.rating === "mid"}>3 ★</Chip>
          <Chip href={hrefFor(filter, { rating: "high" })} active={filter.rating === "high"}>4–5 ★</Chip>
          <span className="mx-1 w-px shrink-0 bg-border" aria-hidden />
          <Chip href={hrefFor(filter, { sort: "newest" })} active={filter.sort === "newest"}>Newest</Chip>
          <Chip href={hrefFor(filter, { sort: "oldest" })} active={filter.sort === "oldest"}>Oldest</Chip>
          <Chip href={hrefFor(filter, { sort: "lowest" })} active={filter.sort === "lowest"}>Lowest first</Chip>
        </nav>
      </div>

      {entries.length === 0 ? (
        <EmptyState
          icon={<InboxIcon className="size-5" aria-hidden />}
          title={
            filter.q
              ? `No comments match "${filter.q}"`
              : filter.status === "new" && filter.rating === "all"
                ? "You're all caught up"
                : "No feedback here"
          }
          body={
            summary.last30Count === 0 && filter.status === "new"
              ? "When guests send feedback from your page, it will appear here."
              : "Try another filter."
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
