import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  PlusIcon,
  SearchIcon,
  StoreIcon,
  UserIcon,
  XIcon,
} from "lucide-react"
import { cn } from "cn"
import { EmptyState, PageHeader } from "@/components/dashboard/page-states"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { StatusActions } from "@/features/super-admin/components/status-actions"
import { getAdminGate } from "@/features/super-admin/guard"
import {
  ADMIN_PAGE_SIZE,
  countRestaurantsByStatus,
  listRestaurantsForAdmin,
  type AdminRestaurantRow,
} from "@/features/super-admin/queries"
import { adminListFilterSchema } from "@/features/super-admin/schemas"
import { AdminCardListSkeleton } from "@/components/dashboard/page-skeletons"
import { cldUrl } from "@/lib/cloudinary-url"

export const metadata: Metadata = { title: "Restaurants" }

const dayFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" })
const DAY_MS = 86_400_000

/** Follow-up views, as filter chips under the status tabs (UX audit Step 15). Order = chip order. */
const PLAN_VIEWS = {
  "not-live": {
    chip: "Not live yet",
    title: "Not live yet",
    hint: "waiting for approval, or approved but not published",
    empty: "Every restaurant is live",
  },
  "never-scanned": {
    chip: "Never scanned",
    title: "Never scanned",
    hint: "no QR code or NFC tag has been scanned yet",
    empty: "Every restaurant has had a scan",
  },
  "trial-ending": {
    chip: "Trial ending",
    title: "Trials ending in 7 days",
    hint: "soonest first",
    empty: "No trials end in the next 7 days",
  },
  none: {
    chip: "No plan",
    title: "Without a plan",
    hint: "trial or subscription ended; public links redirect home",
    empty: "Every restaurant has a plan",
  },
} as const

const SORTS = [
  { key: "newest", label: "Newest" },
  { key: "oldest", label: "Oldest" },
  { key: "name", label: "A–Z" },
] as const

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : (parts[0] ?? "?").slice(0, 2)).toUpperCase()
}

/** "Today", "Yesterday", "5 days ago", then a date. */
function sinceLabel(iso: string | null) {
  if (!iso) return "Never scanned"
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / DAY_MS)
  if (days <= 0) return "Last scan today"
  if (days === 1) return "Last scan yesterday"
  if (days < 30) return `Last scan ${days} days ago`
  return `Last scan ${dayFmt.format(new Date(iso))}`
}

function Avatar({ r, live }: { r: AdminRestaurantRow; live: boolean }) {
  if (r.logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- Cloudinary already resizes it.
      <img src={cldUrl(r.logoUrl, { width: 88, height: 88 })} alt="" className="size-11 shrink-0 rounded-xl bg-muted object-cover" />
    )
  }
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-11 shrink-0 place-items-center rounded-xl font-heading text-sm font-bold",
        live ? "bg-brand-black text-brand-lime" : "bg-muted text-muted-foreground",
      )}
    >
      {initials(r.name)}
    </span>
  )
}

function LiveBadge({ live }: { live: ReturnType<typeof liveState> }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        live.tone === "live" && "bg-brand-lime text-brand-black",
        live.tone === "warn" && "bg-amber-100 text-amber-900",
        live.tone === "off" && "bg-muted text-muted-foreground",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "size-1.5 rounded-full",
          live.tone === "live" ? "bg-brand-black" : live.tone === "warn" ? "bg-amber-600" : "bg-muted-foreground",
        )}
      />
      {live.label}
    </span>
  )
}

function Owners({ r }: { r: AdminRestaurantRow }) {
  return r.owners.length ? (
    <span className="block truncate">
      {r.owners.map((o) => `${o.email ?? "unknown"}${o.status === "invited" ? " (invited)" : ""}`).join(", ")}
    </span>
  ) : (
    <Link
      href={`/super-admin/restaurants/${r.id}?tab=team`}
      className="relative z-10 inline-flex min-h-11 items-center font-medium text-amber-700 underline-offset-4 hover:underline md:min-h-0"
    >
      No owner yet: add one
    </Link>
  )
}

/** Can a guest actually open this restaurant's page right now? */
function liveState(r: AdminRestaurantRow): { label: string; tone: "live" | "warn" | "off" } {
  if (r.status === "archived") return { label: "Archived", tone: "off" }
  if (r.status === "suspended") return { label: "Suspended", tone: "warn" }
  if (r.status === "pending") return { label: "Awaiting approval", tone: "warn" }
  if (!r.isPublished) return { label: "Unpublished", tone: "off" }
  if (!r.entitled) return { label: "Offline · no plan", tone: "warn" }
  return { label: "Live", tone: "live" }
}

function subscriptionLine(r: AdminRestaurantRow): { title: string; detail?: string } {
  const s = r.subscription
  if (!s) return { title: "No plan", detail: "Trial or subscription ended" }
  const end = s.endsAt ? new Date(s.endsAt) : null
  if (s.status === "trialing") {
    if (!end) return { title: "Free trial" }
    const days = Math.ceil((end.getTime() - Date.now()) / DAY_MS)
    return {
      title: "Free trial",
      detail:
        days > 0 ? `${days} ${days === 1 ? "day" : "days"} left · ends ${dayFmt.format(end)}` : `Ended ${dayFmt.format(end)}`,
    }
  }
  const plan = s.plan ?? "Subscription"
  const until = !end
    ? "No end date"
    : end.getTime() - Date.now() > 50 * 365 * DAY_MS
      ? "No expiry"
      : `Paid until ${dayFmt.format(end)}`
  return s.status === "past_due" ? { title: `${plan} · past due`, detail: until } : { title: plan, detail: until }
}

export default function RestaurantsAdminPage({ searchParams }: PageProps<"/super-admin/restaurants">) {
  return (
    <Suspense fallback={<AdminCardListSkeleton action search />}>
      <List searchParams={searchParams} />
    </Suspense>
  )
}

async function List({ searchParams }: Pick<PageProps<"/super-admin/restaurants">, "searchParams">) {
  const gate = await getAdminGate()
  if (gate.kind !== "ok") return null
  const filter = adminListFilterSchema.parse(await searchParams)
  const [{ rows, total }, counts] = await Promise.all([listRestaurantsForAdmin(filter), countRestaurantsByStatus()])
  // "Pending" only exists for restaurants created before auto-publish (D26); hide the tab when empty.
  const tabs = (["all", "active", "pending", "suspended", "archived"] as const).filter(
    (s) => s !== "pending" || counts.pending > 0 || filter.status === "pending",
  )
  const pages = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE))
  const href = (patch: Partial<typeof filter>) => {
    const next = { ...filter, page: 1, ...patch }
    const p = new URLSearchParams()
    if (next.q) p.set("q", next.q)
    if (next.status !== "all") p.set("status", next.status)
    if (next.plan) p.set("plan", next.plan)
    if (next.sort !== "newest") p.set("sort", next.sort)
    if (next.page > 1) p.set("page", String(next.page))
    return `/super-admin/restaurants${p.size ? `?${p}` : ""}`
  }
  const planView = filter.plan ? PLAN_VIEWS[filter.plan] : null

  return (
    <>
      <PageHeader
        title="Restaurants"
        description={`${total} ${total === 1 ? "restaurant" : "restaurants"}`}
        actions={
          <Button asChild className="h-11">
            <Link href="/super-admin/restaurants/create">
              <PlusIcon aria-hidden /> New restaurant
            </Link>
          </Button>
        }
      />

      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <form method="get" role="search" className="flex gap-2">
          {filter.status !== "all" ? <input type="hidden" name="status" value={filter.status} /> : null}
          {filter.plan ? <input type="hidden" name="plan" value={filter.plan} /> : null}
          {filter.sort !== "newest" ? <input type="hidden" name="sort" value={filter.sort} /> : null}
          <Input
            type="search"
            name="q"
            defaultValue={filter.q}
            placeholder="Search name or web address"
            aria-label="Search restaurants"
            className="h-11 w-full bg-white sm:w-72"
          />
          <Button type="submit" variant="outline" className="h-11 bg-white" aria-label="Search">
            <SearchIcon aria-hidden />
          </Button>
        </form>
        <nav aria-label="Filter by status" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
          {tabs.map((s) => {
            // Tab counts are per status only, so a tab leaves any plan view.
            const active = filter.status === s && !filter.plan
            return (
              <Link
                key={s}
                href={href({ status: s, plan: null })}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border pr-2 pl-4 text-sm font-medium capitalize whitespace-nowrap",
                  active ? "border-brand-black bg-brand-black text-white" : "bg-white hover:bg-muted",
                )}
              >
                {s}
                <span
                  className={cn(
                    "min-w-6 rounded-full px-1.5 py-0.5 text-center text-xs tabular-nums",
                    active ? "bg-white/15" : "bg-muted",
                  )}
                >
                  {counts[s].toLocaleString("en-PK")}
                </span>
              </Link>
            )
          })}
        </nav>
      </div>

      <nav aria-label="Follow up" className="no-scrollbar -mx-1 mb-4 flex items-center gap-2 overflow-x-auto px-1">
        <span className="shrink-0 text-sm text-muted-foreground">Follow up</span>
        {(Object.keys(PLAN_VIEWS) as (keyof typeof PLAN_VIEWS)[]).map((key) => {
          const active = filter.plan === key
          return (
            <Link
              key={key}
              href={href({ plan: active ? null : key, status: "all" })}
              aria-current={active ? "true" : undefined}
              className={cn(
                "inline-flex min-h-11 shrink-0 items-center rounded-full border border-dashed px-4 text-sm font-medium whitespace-nowrap",
                active ? "border-solid border-brand-black bg-brand-black text-white" : "border-input bg-white hover:bg-muted",
              )}
            >
              {PLAN_VIEWS[key].chip}
            </Link>
          )
        })}
      </nav>

      {planView ? (
        <div
          role="status"
          className="mb-4 flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-2xl border bg-white py-2 pr-2 pl-4 text-sm"
        >
          <span>
            <span className="font-semibold">{planView.title}</span>
            <span className="text-muted-foreground"> · {planView.hint}</span>
          </span>
          <Link
            href={href({ plan: null })}
            className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 font-medium hover:bg-muted"
          >
            <XIcon className="size-4" aria-hidden /> Show all
          </Link>
        </div>
      ) : null}

      {rows.length === 0 ? (
        <EmptyState
          icon={<StoreIcon className="size-5" aria-hidden />}
          title={planView ? planView.empty : "No restaurants found"}
          body={planView ? "Nothing to follow up on right now." : "Try another search or filter."}
        />
      ) : (
        <>
          {filter.plan !== "trial-ending" ? (
            <nav aria-label="Sort" className="mb-3 flex items-center justify-end gap-1 text-sm">
              <span className="mr-1 text-muted-foreground">Sort</span>
              {SORTS.map((s) => (
                <Link
                  key={s.key}
                  href={href({ sort: s.key })}
                  aria-current={filter.sort === s.key ? "true" : undefined}
                  className={cn(
                    "inline-flex min-h-11 items-center rounded-full px-3 font-medium md:min-h-9",
                    filter.sort === s.key ? "bg-brand-black text-white" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {s.label}
                </Link>
              ))}
            </nav>
          ) : null}

          {/* Phones: one card per restaurant. */}
          <ul className="space-y-3 md:hidden">
            {rows.map((r) => {
              const live = liveState(r)
              const sub = subscriptionLine(r)
              return (
                <li key={r.id}>
                  <Card className="relative gap-3 py-4">
                    <CardContent className="space-y-3 px-4">
                      <div className="flex min-w-0 items-start gap-3">
                        <Avatar r={r} live={live.tone === "live"} />
                        <div className="min-w-0 flex-1">
                          {/* The name's ::after makes the whole card open the restaurant. */}
                          <Link
                            href={`/super-admin/restaurants/${r.id}`}
                            className="block truncate font-heading font-semibold after:absolute after:inset-0 after:rounded-2xl after:content-['']"
                          >
                            {r.name}
                          </Link>
                          <p className="truncate text-sm text-muted-foreground">
                            {[r.city, r.category].filter(Boolean).join(" · ") || `/b/${r.slug}`}
                          </p>
                        </div>
                        <div className="relative z-10 -mt-1 -mr-2">
                          <StatusActions restaurantId={r.id} name={r.name} status={r.status} />
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
                        <LiveBadge live={live} />
                        <span className="font-medium">{sub.title}</span>
                        {sub.detail ? <span className="text-xs text-muted-foreground">{sub.detail}</span> : null}
                      </div>
                      <div className="flex items-center justify-between gap-3 border-t pt-3 text-sm">
                        <span className="flex min-w-0 items-center gap-1.5">
                          <UserIcon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                          <Owners r={r} />
                        </span>
                        <span className="shrink-0 tabular-nums">
                          <span className="font-semibold">{r.scans.toLocaleString("en-PK")}</span>
                          <span className="text-muted-foreground"> scans</span>
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </li>
              )
            })}
          </ul>

          {/* Tablets and up: a table. Location and joined date need the width of a desktop. */}
          <div className="hidden overflow-hidden rounded-2xl border bg-white md:block">
            <table className="w-full table-fixed text-sm">
              <colgroup>
                <col />
                <col className="hidden w-40 lg:table-column" />
                <col className="w-52" />
                <col className="w-32" />
                <col className="hidden w-28 xl:table-column" />
                <col className="w-14" />
              </colgroup>
              <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-2.5 font-medium">Restaurant</th>
                  <th scope="col" className="hidden px-3 py-2.5 font-medium lg:table-cell">Location</th>
                  <th scope="col" className="px-3 py-2.5 font-medium">Page & plan</th>
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">Scans</th>
                  <th scope="col" className="hidden px-3 py-2.5 font-medium xl:table-cell">Joined</th>
                  <th scope="col" className="px-2 py-2.5">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const live = liveState(r)
                  const sub = subscriptionLine(r)
                  return (
                    <tr key={r.id} className="relative border-t align-middle transition-colors hover:bg-muted/40">
                      <td className="px-4 py-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar r={r} live={live.tone === "live"} />
                          <div className="min-w-0">
                            {/* The name's ::after covers the row, so the whole row opens the restaurant. */}
                            <Link
                              href={`/super-admin/restaurants/${r.id}`}
                              className="block truncate font-heading font-semibold after:absolute after:inset-0 after:content-[''] hover:underline"
                            >
                              {r.name}
                            </Link>
                            <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                              {live.tone === "live" ? (
                                <a
                                  href={`/b/${r.slug}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="relative z-10 inline-flex shrink-0 items-center gap-0.5 underline-offset-4 hover:text-foreground hover:underline"
                                >
                                  /b/{r.slug}
                                  <ExternalLinkIcon className="size-3" aria-hidden />
                                  <span className="sr-only">(opens public page)</span>
                                </a>
                              ) : (
                                <span className="shrink-0">/b/{r.slug}</span>
                              )}
                              <span aria-hidden>·</span>
                              <span className="min-w-0">
                                <Owners r={r} />
                              </span>
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="hidden px-3 py-3 lg:table-cell">
                        <span className="block truncate">{r.city ?? <span className="text-muted-foreground">No city</span>}</span>
                        <span className="block truncate text-xs text-muted-foreground">{r.category ?? "No category"}</span>
                      </td>
                      <td className="px-3 py-3">
                        <LiveBadge live={live} />
                        <span className="mt-1 block truncate">
                          <span className="font-medium">{sub.title}</span>
                          {sub.detail ? <span className="block truncate text-xs text-muted-foreground">{sub.detail}</span> : null}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <span className="block font-semibold tabular-nums">{r.scans.toLocaleString("en-PK")}</span>
                        <span className="block truncate text-xs text-muted-foreground">{sinceLabel(r.lastScanAt)}</span>
                      </td>
                      <td className="hidden px-3 py-3 text-muted-foreground xl:table-cell">
                        {dayFmt.format(new Date(r.createdAt))}
                      </td>
                      <td className="px-2 py-3 text-right">
                        <div className="relative z-10 inline-flex">
                          <StatusActions restaurantId={r.id} name={r.name} status={r.status} />
                        </div>
                      </td>
                    </tr>
                  )
                })}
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
