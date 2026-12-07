import Link from "next/link"
import {
  CreditCardIcon,
  LayersIcon,
  ReceiptTextIcon,
  ScrollTextIcon,
  ShieldCheckIcon,
  StoreIcon,
  TagsIcon,
  UsersIcon,
  UtensilsIcon,
  type LucideIcon,
} from "lucide-react"
import { cn } from "cn"
import { auditActionLabel, auditArea, auditFieldNames } from "../audit-labels"
import type { AuditRow } from "../queries"

const TZ = "Asia/Karachi"
const timeFmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: TZ })
const dayFmt = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: TZ,
})
const shortFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: TZ,
})
const dayKeyFmt = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: TZ })

const AREA_ICON: Record<string, LucideIcon> = {
  restaurant: StoreIcon,
  member: UsersIcon,
  menu: UtensilsIcon,
  payment: ReceiptTextIcon,
  subscription: CreditCardIcon,
  plan: LayersIcon,
  business_category: TagsIcon,
  admin: ShieldCheckIcon,
}

function describeMeta(meta: AuditRow["metadata"]): string {
  if (!meta || typeof meta !== "object" || Array.isArray(meta)) return ""
  const m = meta as Record<string, unknown>
  if (m.from && m.to) return `${m.from} → ${m.to}${m.reason ? ` (${m.reason})` : ""}`
  if (Array.isArray(m.changed)) return `Changed ${auditFieldNames(m.changed.map(String)).join(", ")}`
  if (m.role) return `Role: ${m.role}`
  if (m.slug) return `/${m.slug}`
  return ""
}

function dayLabel(key: string, now: Date) {
  const today = dayKeyFmt.format(now)
  const yesterday = dayKeyFmt.format(new Date(now.getTime() - 86_400_000))
  const date = dayFmt.format(new Date(`${key}T12:00:00+05:00`))
  if (key === today) return `Today · ${date}`
  if (key === yesterday) return `Yesterday · ${date}`
  return date
}

function Entry({ r, showRestaurant, showDate }: { r: AuditRow; showRestaurant: boolean; showDate: boolean }) {
  const Icon = AREA_ICON[auditArea(r.action)] ?? ScrollTextIcon
  const details = describeMeta(r.metadata)
  return (
    <li className="flex gap-3 px-4 py-3.5">
      <span aria-hidden className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-muted text-foreground/70">
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-medium">{auditActionLabel(r.action)}</span>
            {showRestaurant && r.restaurantName ? (
              r.restaurantId && r.restaurantName !== "deleted restaurant" ? (
                <Link
                  href={`/super-admin/restaurants/${r.restaurantId}`}
                  className="relative hit-target inline-flex max-w-full items-center gap-1 truncate rounded-full bg-muted px-2 py-0.5 text-xs font-medium underline-offset-4 hover:underline"
                >
                  <StoreIcon className="size-3 shrink-0" aria-hidden />
                  {r.restaurantName}
                </Link>
              ) : (
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{r.restaurantName}</span>
              )
            ) : null}
          </p>
          <time dateTime={r.createdAt} className="shrink-0 text-xs text-muted-foreground tabular-nums">
            {showDate ? shortFmt.format(new Date(r.createdAt)) : timeFmt.format(new Date(r.createdAt))}
          </time>
        </div>
        {details ? <p className="mt-0.5 text-sm text-muted-foreground">{details}</p> : null}
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
          <span className="break-all">
            {r.actorEmail ?? <span title="Recorded by the system (database trigger or scheduled job)">Automatic</span>}
          </span>
          {r.actorRole === "super_admin" ? (
            <span className="rounded-full bg-brand-black px-1.5 py-px text-[0.75rem] font-semibold text-brand-lime">Admin</span>
          ) : null}
          <span aria-hidden>·</span>
          <code className="font-mono">{r.action}</code>
          {r.requestId ? (
            <>
              <span aria-hidden>·</span>
              <Link
                href={`/super-admin/audit-logs?request=${r.requestId}`}
                title={`Request ${r.requestId}: show every entry from this action`}
                className="relative hit-target font-mono underline-offset-4 hover:underline"
              >
                <span className="sr-only">Request reference </span>ref {r.requestId.slice(0, 8)}
              </Link>
            </>
          ) : null}
        </p>
      </div>
    </li>
  )
}

/**
 * Read-only audit trail as a feed (works at 320px without sideways scrolling).
 * `grouped` adds day headings; otherwise each entry shows its date. Values render as text, never HTML.
 */
export function AuditTable({
  rows,
  showRestaurant = true,
  grouped = false,
}: {
  rows: AuditRow[]
  showRestaurant?: boolean
  grouped?: boolean
}) {
  if (!rows.length) return <p className="text-sm text-muted-foreground">No audit events.</p>

  const list = (items: AuditRow[], showDate: boolean) => (
    <ol className={cn("divide-y overflow-hidden rounded-2xl bg-white border")}>
      {items.map((r) => (
        <Entry key={r.id} r={r} showRestaurant={showRestaurant} showDate={showDate} />
      ))}
    </ol>
  )

  if (!grouped) return list(rows, true)

  const days = new Map<string, AuditRow[]>()
  for (const r of rows) {
    const key = dayKeyFmt.format(new Date(r.createdAt))
    days.set(key, [...(days.get(key) ?? []), r])
  }
  const now = new Date()
  return (
    <div className="space-y-6">
      {[...days.entries()].map(([key, items]) => (
        <section key={key} aria-label={dayLabel(key, now)}>
          <h2 className="mb-2 flex items-center justify-between text-[0.8125rem] font-semibold text-muted-foreground lg:text-xs lg:tracking-wide lg:uppercase">
            <span>{dayLabel(key, now)}</span>
            <span className="font-medium normal-case tabular-nums">
              {items.length} {items.length === 1 ? "entry" : "entries"}
            </span>
          </h2>
          {list(items, false)}
        </section>
      ))}
    </div>
  )
}
