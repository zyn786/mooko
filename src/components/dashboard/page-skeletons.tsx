import type { ReactNode } from "react"
import { cn } from "cn"
import { Skeleton } from "@/components/ui/skeleton"

/*
 * Loading skeletons shaped like each page (2026-12-11). Each mirrors its page's real blocks:
 * same card radii, borders, grids and approximate heights, so the content fills in place
 * instead of jumping. Card shells are real white bordered boxes; only the text/media inside
 * pulses. Parts already rendered outside a page's Suspense (e.g. Settings' back link and
 * header) are left out of that page's skeleton.
 */

/* ---------------- Building blocks ---------------- */

function Region({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div role="status" aria-busy="true" aria-label="Loading" className={className}>
      {children}
    </div>
  )
}

/** Mirrors PageHeader (default layout): title, description, optional action button. */
export function HeaderSkeleton({ description = true, action = false, back = false }: { description?: boolean; action?: boolean; back?: boolean }) {
  return (
    <>
      {back ? (
        <div className="mb-2 flex min-h-11 items-center">
          <Skeleton className="h-4 w-20" />
        </div>
      ) : null}
      <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-2.5">
          <Skeleton className="h-9 w-52 rounded-lg lg:h-8" />
          {description ? <Skeleton className="h-5 w-80 max-w-full" /> : null}
        </div>
        {action ? <Skeleton className="h-12 w-full rounded-xl sm:h-11 sm:w-36" /> : null}
      </div>
    </>
  )
}

function Card({ className, children }: { className?: string; children?: ReactNode }) {
  return <div className={cn("rounded-2xl border bg-white p-4 sm:p-6", className)}>{children}</div>
}

/** Card with a title line and a few text lines (the common Card shape). */
function TextCard({ className, lines = 3 }: { className?: string; lines?: number }) {
  return (
    <Card className={cn("space-y-3", className)}>
      <Skeleton className="h-5 w-40" />
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={cn("h-4", i === lines - 1 ? "w-1/2" : "w-full")} />
      ))}
    </Card>
  )
}

/** Mirrors StatTile: label, big number, optional sparkline. */
function StatTiles({ count, className, sparkline = false }: { count: number; className: string; sparkline?: boolean }) {
  return (
    <div className={cn("grid gap-3", className)}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="space-y-2.5 rounded-2xl border bg-white px-3 py-3 sm:px-4 sm:py-4">
          <Skeleton className="h-3.5 w-20" />
          <Skeleton className="h-7 w-16 rounded-lg sm:h-8" />
          {sparkline ? <Skeleton className="h-5 w-full sm:h-6" /> : null}
        </div>
      ))}
    </div>
  )
}

/** Grouped list: one bordered box with hairline rows (icon, two lines, trailing bit). */
function Rows({ count, icon = true, trailing = true, className }: { count: number; icon?: boolean; trailing?: boolean; className?: string }) {
  return (
    <div className={cn("divide-y overflow-hidden rounded-2xl border bg-white", className)}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex min-h-16 items-center gap-3 px-4 py-3">
          {icon ? <Skeleton className="size-10 shrink-0 rounded-xl" /> : null}
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className={cn("h-4", i % 2 ? "w-36" : "w-48", "max-w-full")} />
            <Skeleton className="h-3.5 w-28 max-w-full" />
          </div>
          {trailing ? <Skeleton className="h-4 w-4 shrink-0 rounded" /> : null}
        </div>
      ))}
    </div>
  )
}

/** Row of filter / status chips. */
function Chips({ count, className }: { count: number; className?: string }) {
  return (
    <div className={cn("mb-6 flex gap-2 overflow-hidden", className)}>
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className={cn("h-11 shrink-0 rounded-full", i % 3 === 0 ? "w-24" : i % 3 === 1 ? "w-20" : "w-28")} />
      ))}
    </div>
  )
}

/** Admin section tab strip (AdminSectionTabs). */
function Tabs({ count = 3 }: { count?: number }) {
  return (
    <div className="-mt-2 mb-6 flex gap-6 border-b pb-3">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className="h-5 w-24" />
      ))}
    </div>
  )
}

/** Form card: title, then label + 48px field pairs (two columns from sm when `columns`). */
function FormCard({ fields, columns = false, className }: { fields: number; columns?: boolean; className?: string }) {
  return (
    <Card className={className}>
      <Skeleton className="h-5 w-40" />
      <div className={cn("mt-5 grid gap-5", columns && "sm:grid-cols-2")}>
        {Array.from({ length: fields }, (_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-12 w-full rounded-xl sm:h-11" />
          </div>
        ))}
      </div>
    </Card>
  )
}

/** Card with a 40px icon header row (Settings > Privacy / Security cards). */
function IconCard({ className, body = 1 }: { className?: string; body?: number }) {
  return (
    <Card className={className}>
      <div className="flex items-start gap-3">
        <Skeleton className="size-10 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1 space-y-2 pt-0.5">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-4 w-full max-w-md" />
        </div>
      </div>
      {Array.from({ length: body }, (_, i) => (
        <Skeleton key={i} className="mt-4 h-4 w-3/4" />
      ))}
    </Card>
  )
}

/** Black card (home hero, feedback summary, QR link card, admin revenue). Lines are white/10. */
function BlackCard({ className, children }: { className?: string; children?: ReactNode }) {
  return <div className={cn("rounded-2xl bg-brand-black p-4 sm:p-5", className)}>{children}</div>
}
const onBlack = "bg-white/10"

function TableBox({ rows, cols, minWidth }: { rows: number; cols: number; minWidth: string }) {
  return (
    <div className="overflow-hidden rounded-2xl border bg-white">
      <div className={cn("grid gap-4 border-b bg-muted/40 px-4 py-3.5", minWidth)} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {Array.from({ length: cols }, (_, i) => (
          <Skeleton key={i} className="h-3 w-16" />
        ))}
      </div>
      <div className="divide-y">
        {Array.from({ length: rows }, (_, r) => (
          <div key={r} className={cn("grid items-center gap-4 px-4 py-4", minWidth)} style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
            {Array.from({ length: cols }, (_, c) => (
              <Skeleton key={c} className={cn("h-4", c === 0 ? "w-full" : c % 2 ? "w-16" : "w-20")} />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------------- Generic (kept for anything not mapped yet) ---------------- */

export function PageSkeleton() {
  return (
    <Region>
      <HeaderSkeleton />
      <div className="space-y-4">
        <TextCard className="h-40" />
        <TextCard className="h-40" />
      </div>
    </Region>
  )
}

/* ---------------- Dashboard ---------------- */

/** /dashboard: black hero with week tiles, quick actions, two cards. */
export function DashboardHomeSkeleton() {
  return (
    <Region className="space-y-6 max-sm:space-y-4">
      <div className="rounded-3xl bg-brand-black p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <Skeleton className={cn("size-12 shrink-0 rounded-2xl sm:size-14", onBlack)} />
          <div className="space-y-2">
            <Skeleton className={cn("h-6 w-44", onBlack)} />
            <Skeleton className={cn("h-4 w-24", onBlack)} />
          </div>
        </div>
        <Skeleton className={cn("mt-4 h-9 w-56 max-w-full rounded-full", onBlack)} />
        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-white/10 pt-4 sm:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className={cn("h-[4.5rem] rounded-2xl", onBlack)} />
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex items-center gap-3 rounded-2xl border bg-white p-4 sm:min-h-32 sm:flex-col sm:items-start sm:justify-between">
            <Skeleton className="size-9 shrink-0 rounded-xl sm:size-10" />
            <Skeleton className="h-4 w-24" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <TextCard className="h-80" lines={5} />
        <TextCard className="h-80" lines={5} />
      </div>
    </Region>
  )
}

/** /dashboard/analytics */
export function AnalyticsSkeleton() {
  return (
    <Region>
      <HeaderSkeleton />
      <div className="mb-6 flex flex-col gap-2 rounded-2xl border bg-white p-2 lg:flex-row">
        <Skeleton className="h-12 w-full rounded-xl lg:w-80" />
        <Skeleton className="h-14 w-full rounded-xl lg:w-48" />
        <Skeleton className="hidden h-14 w-48 rounded-xl lg:block" />
      </div>
      <StatTiles count={6} className="grid-cols-2 md:grid-cols-3" sparkline />
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-16 rounded-2xl" />
        ))}
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {Array.from({ length: 2 }, (_, i) => (
          <Card key={i} className="space-y-4">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-[200px] w-full rounded-xl" />
          </Card>
        ))}
      </div>
    </Region>
  )
}

/** /dashboard/branches and /dashboard/staff: back link, header + action, cards. */
export function TeamListSkeleton({ grid = false }: { grid?: boolean }) {
  return (
    <Region>
      <HeaderSkeleton back action />
      {/* Phones: one grouped list. */}
      <Rows count={3} className="sm:hidden" />
      <div className={cn("hidden gap-3 sm:grid", grid && "md:grid-cols-2")}>
        {Array.from({ length: grid ? 4 : 3 }, (_, i) => (
          <Card key={i} className={cn("flex items-center gap-4", grid ? "h-40" : "h-24")}>
            <Skeleton className="size-11 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-44" />
              <Skeleton className="h-4 w-56 max-w-full" />
            </div>
          </Card>
        ))}
      </div>
    </Region>
  )
}

/** /dashboard/feedback */
export function FeedbackSkeleton() {
  return (
    <Region>
      <HeaderSkeleton action />
      <BlackCard className="grid gap-5 md:grid-cols-[1fr_auto]">
        <div className="flex gap-5">
          <Skeleton className={cn("h-14 w-20 rounded-xl", onBlack)} />
          <div className="flex-1 space-y-2">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className={cn("h-3 w-full", onBlack)} />
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 md:w-80">
          <Skeleton className={cn("h-24 rounded-2xl", onBlack)} />
          <Skeleton className={cn("h-24 rounded-2xl", onBlack)} />
        </div>
      </BlackCard>
      <div className="my-4 flex flex-wrap gap-2 rounded-2xl border bg-white p-2">
        <Skeleton className="h-11 w-full rounded-xl sm:w-72" />
        <Skeleton className="h-11 w-28 rounded-xl" />
        <Skeleton className="h-11 w-28 rounded-xl" />
        <Skeleton className="h-11 flex-1 rounded-xl max-sm:basis-full" />
      </div>
      <div className="space-y-2">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="overflow-hidden rounded-2xl border bg-white">
            <div className="space-y-3 p-4">
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-4 w-16" />
              </div>
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>
            <div className="border-t bg-muted/40 px-4 py-3">
              <Skeleton className="h-5 w-32" />
            </div>
          </div>
        ))}
      </div>
    </Region>
  )
}

/** /dashboard/menu: compact header, search + chips, category cards with item rows. */
export function MenuEditorSkeleton() {
  return (
    <Region>
      <div className="mb-4 flex items-center justify-between gap-3 sm:mb-8 sm:items-end">
        <div className="space-y-2.5">
          <Skeleton className="h-8 w-44 rounded-lg" />
          <Skeleton className="hidden h-5 w-72 sm:block" />
        </div>
        <Skeleton className="size-10 rounded-xl sm:h-11 sm:w-36" />
      </div>
      <Skeleton className="h-11 w-full rounded-full" />
      <div className="mt-3 mb-4 flex gap-2 overflow-hidden">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-8 w-20 shrink-0 rounded-full lg:h-9" />
        ))}
      </div>
      <div className="space-y-3">
        {Array.from({ length: 2 }, (_, c) => (
          <div key={c} className="overflow-hidden rounded-2xl border bg-white">
            <div className="flex min-h-[52px] items-center justify-between px-4">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-4 w-10" />
            </div>
            <div className="divide-y border-t">
              {Array.from({ length: 3 }, (_, r) => (
                <div key={r} className="flex items-center gap-3 px-4 py-3">
                  <Skeleton className="size-16 shrink-0 rounded-xl lg:size-14" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-40 max-w-full" />
                    <Skeleton className="h-3.5 w-24" />
                  </div>
                  <Skeleton className="h-6 w-11 shrink-0 rounded-full" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Region>
  )
}

/** /dashboard/profile: back, header, publish card, then tabs (lg) or section rows (phones). */
export function ProfileEditorSkeleton() {
  return (
    <Region>
      <HeaderSkeleton back />
      <Card className="mb-6 flex items-center gap-3 py-4 sm:py-4">
        <Skeleton className="size-11 shrink-0 rounded-xl" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-4 w-56 max-w-full" />
        </div>
        <Skeleton className="h-6 w-11 rounded-full" />
      </Card>
      <div className="hidden lg:block">
        <div className="mb-6 flex gap-2">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-11 w-28 rounded-full" />
          ))}
        </div>
        <FormCard fields={4} columns className="max-w-3xl" />
      </div>
      <div className="space-y-3 lg:hidden">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex min-h-16 items-center gap-3 rounded-2xl border bg-white px-4 py-3">
            <Skeleton className="size-10 shrink-0 rounded-xl" />
            <Skeleton className="h-4 w-36" />
          </div>
        ))}
      </div>
    </Region>
  )
}

/** /dashboard/qr */
export function QrSkeleton() {
  return (
    <Region>
      <HeaderSkeleton action />
      <div className="grid gap-4 lg:grid-cols-5">
        <BlackCard className="space-y-4 sm:p-6 lg:col-span-3">
          <Skeleton className={cn("h-7 w-28 rounded-full", onBlack)} />
          <Skeleton className={cn("h-7 w-64 max-w-full", onBlack)} />
          <Skeleton className={cn("h-4 w-48", onBlack)} />
          <Skeleton className={cn("h-11 w-full rounded-xl", onBlack)} />
        </BlackCard>
        <TextCard className="lg:col-span-2" lines={3} />
      </div>
      <Skeleton className="mt-8 mb-4 h-6 w-32" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 2 }, (_, i) => (
          <Card key={i} className="space-y-4">
            <Skeleton className="mx-auto size-28 rounded-xl sm:size-34" />
            <Skeleton className="h-5 w-32" />
            <div className="grid grid-cols-2 gap-3">
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
            </div>
            <Skeleton className="h-11 w-full rounded-xl" />
          </Card>
        ))}
      </div>
    </Region>
  )
}

/** /dashboard/qr/print */
export function QrPrintSkeleton() {
  return (
    <Region>
      <div className="mb-6 flex items-start justify-between gap-4">
        <div className="space-y-2.5">
          <Skeleton className="h-11 w-20 rounded-xl" />
          <Skeleton className="h-9 w-52 rounded-lg" />
          <Skeleton className="h-5 w-64 max-w-full" />
        </div>
        <Skeleton className="h-11 w-28 shrink-0 rounded-xl" />
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        {Array.from({ length: 2 }, (_, i) => (
          <div key={i} className="flex h-[26rem] flex-col items-center justify-center gap-4 rounded-3xl border bg-white p-8">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="size-48 rounded-xl" />
            <Skeleton className="h-8 w-32 rounded-full" />
          </div>
        ))}
      </div>
    </Region>
  )
}

/** /dashboard/settings (header is outside): two grouped lists. */
export function SettingsHubSkeleton() {
  return (
    <Region className="max-w-2xl space-y-8">
      {[5, 3].map((n, g) => (
        <div key={g} className="space-y-2">
          <Skeleton className="h-4 w-24" />
          <Rows count={n} />
        </div>
      ))}
    </Region>
  )
}

/** /dashboard/settings/account (header is outside). */
export function AccountSkeleton() {
  return (
    <Region>
      <FormCard fields={4} columns />
    </Region>
  )
}

/** /dashboard/settings/billing (header is outside). */
export function BillingSkeleton() {
  return (
    <Region className="space-y-6">
      <IconCard className="h-32" />
      <div className="space-y-3">
        <Skeleton className="h-6 w-24" />
        <div className="grid gap-3 sm:grid-cols-2">
          <TextCard className="h-40" />
          <TextCard className="h-40" />
        </div>
      </div>
      <FormCard fields={3} />
    </Region>
  )
}

/** /dashboard/settings/notifications (header is outside). */
export function NotificationsSkeleton() {
  return (
    <Region className="space-y-6">
      <FormCard fields={1} />
      <Card className="space-y-4">
        <Skeleton className="h-5 w-40" />
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="flex items-center justify-between gap-4">
            <Skeleton className="h-4 w-56 max-w-full" />
            <Skeleton className="h-6 w-11 shrink-0 rounded-full" />
          </div>
        ))}
      </Card>
    </Region>
  )
}

/** /dashboard/settings/privacy (header is outside). */
export function PrivacySettingsSkeleton() {
  return (
    <Region className="max-w-2xl space-y-4">
      <IconCard body={4} />
      <IconCard />
      <IconCard />
      <IconCard />
    </Region>
  )
}

/** /dashboard/settings/security (header is outside). */
export function SecuritySkeleton() {
  return (
    <Region className="space-y-4">
      <IconCard />
      <IconCard body={2} />
    </Region>
  )
}

/* ---------------- Super admin ---------------- */

/** /super-admin overview */
export function AdminOverviewSkeleton() {
  return (
    <Region>
      <HeaderSkeleton description={false} action />
      <div className="grid gap-3 md:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <TextCard key={i} className="h-44" lines={2} />
        ))}
      </div>
      <Skeleton className="mt-10 mb-3 h-5 w-24" />
      <div className="grid gap-3 lg:grid-cols-3">
        <BlackCard className="h-48 space-y-4 py-6 lg:col-span-2">
          <Skeleton className={cn("h-4 w-28", onBlack)} />
          <Skeleton className={cn("h-10 w-48", onBlack)} />
          <Skeleton className={cn("h-16 w-full sm:w-64", onBlack)} />
        </BlackCard>
        <StatTiles count={2} className="grid-cols-2 lg:grid-cols-1" />
      </div>
      <Skeleton className="mt-10 mb-3 h-5 w-32" />
      <TextCard className="h-56" />
    </Region>
  )
}

/** Audit log: chips, then day sections of feed rows. */
export function AdminFeedSkeleton() {
  return (
    <Region>
      <HeaderSkeleton />
      <Chips count={9} />
      <Skeleton className="mb-3 h-4 w-32" />
      <div className="space-y-6">
        {Array.from({ length: 2 }, (_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Rows count={4} trailing={false} />
          </div>
        ))}
      </div>
    </Region>
  )
}

/** Tables (payments, subscriptions): header, section tabs, status chips, 8-column table. */
export function AdminTableSkeleton() {
  return (
    <Region>
      <HeaderSkeleton />
      <Tabs />
      <Chips count={7} />
      <div className="overflow-x-auto">
        <TableBox rows={8} cols={8} minWidth="min-w-[48rem]" />
      </div>
    </Region>
  )
}

/** Card lists (restaurants, inbox): header, toolbar/chips, cards. */
export function AdminCardListSkeleton({ action = false, tall = false, search = false }: { action?: boolean; tall?: boolean; search?: boolean }) {
  return (
    <Region>
      <HeaderSkeleton action={action} />
      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:justify-between">
        {search ? <Skeleton className="h-11 w-full rounded-xl sm:w-72" /> : null}
        <Chips count={search ? 4 : 3} className="mb-0" />
      </div>
      <div className="space-y-3">
        {Array.from({ length: 3 }, (_, i) => (
          <Card key={i} className={cn("flex gap-4", tall ? "h-64 flex-col" : "h-60 flex-col md:h-32 md:flex-row md:items-center")}>
            <div className="flex flex-1 items-center gap-3">
              <Skeleton className="size-11 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-48 max-w-full" />
                <Skeleton className="h-4 w-36" />
              </div>
            </div>
            {tall ? <Skeleton className="h-16 w-full rounded-xl" /> : null}
            <Skeleton className="h-11 w-28 rounded-xl" />
          </Card>
        ))}
      </div>
    </Region>
  )
}

/** Editors made of form cards (brand page, categories, plans, payment settings, create). */
export function AdminFormsSkeleton({ tabs = false, cards = 2, narrow = false, action = false }: { tabs?: boolean; cards?: number; narrow?: boolean; action?: boolean }) {
  return (
    <Region className={cn(narrow && "mx-auto max-w-2xl")}>
      <HeaderSkeleton action={action} />
      {tabs ? <Tabs /> : null}
      <div className="max-w-4xl space-y-4">
        {Array.from({ length: cards }, (_, i) => (
          <FormCard key={i} fields={4} columns />
        ))}
      </div>
    </Region>
  )
}

/** /super-admin/restaurants/[id]: back, black identity card, tab pills, stats, cards. */
export function AdminRestaurantSkeleton() {
  return (
    <Region>
      <div className="mb-4 flex min-h-11 items-center">
        <Skeleton className="h-4 w-24" />
      </div>
      <BlackCard className="mb-6 flex items-center gap-4 sm:p-6">
        <Skeleton className={cn("size-16 shrink-0 rounded-2xl", onBlack)} />
        <div className="flex-1 space-y-2.5">
          <Skeleton className={cn("h-7 w-56 max-w-full", onBlack)} />
          <Skeleton className={cn("h-4 w-40", onBlack)} />
        </div>
      </BlackCard>
      <div className="mb-6 flex gap-2">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-10 w-24 rounded-full" />
        ))}
      </div>
      <StatTiles count={4} className="grid-cols-2 md:grid-cols-4" />
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <TextCard key={i} className="h-72" lines={5} />
        ))}
      </div>
    </Region>
  )
}

/** /super-admin/payments/[id] */
export function AdminPaymentSkeleton() {
  return (
    <Region>
      <HeaderSkeleton />
      <Skeleton className="mb-4 h-4 w-28" />
      <div className="space-y-6">
        <Card className="grid gap-4 sm:grid-cols-2 sm:p-4">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-4 w-36" />
            </div>
          ))}
        </Card>
        <TextCard className="h-64 sm:p-4" lines={4} />
      </div>
    </Region>
  )
}

/** /super-admin/users: banner, list + side form. */
export function AdminUsersSkeleton() {
  return (
    <Region>
      <HeaderSkeleton />
      <Skeleton className="mb-6 h-14 w-full rounded-2xl" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <Rows count={4} trailing={false} />
        <FormCard fields={2} />
      </div>
    </Region>
  )
}
