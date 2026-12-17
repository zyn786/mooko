import Link from "next/link"
import { CalendarClockIcon, RepeatIcon, UserPlusIcon, UsersRoundIcon } from "lucide-react"
import { cn } from "cn"
import { SEGMENTED_TRACK, segmentClass } from "@/components/ui/segmented"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { topSlots, type GuestSummary } from "@/lib/engines/analytics"
import { LineChart } from "./line-chart"
import { PeakHours, hourLabel } from "./peak-hours"
import type { Term } from "./metric-glossary"
import { StatTile } from "./stat-tile"

// Branch names vary in number and length: content-width segments that wrap onto new lines.
const BRANCH_SEGMENT = "flex-auto basis-auto"

const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

/** Definitions of the guest numbers, for the page's "What the numbers mean". */
export const GUEST_TERMS: Term[] = [
  {
    term: "Guest visits",
    definition: "Guests with a Mooko profile who opened your page or card, or got a stamp. Each guest counts once a day.",
  },
  { term: "New guests", definition: "Guests on their first visit to your restaurant." },
  { term: "Returning guests", definition: "Visits by guests who had been before." },
]

function change(now: number, before: number | undefined): number | null {
  if (before === undefined || before === 0) return null
  return Math.round(((now - before) / before) * 100)
}

/**
 * V2 guest numbers (M7): guests with a Mooko profile, from the analytics rollups. Counts only,
 * never people. Shown under the V1 numbers while V2_ANALYTICS is on. Stamp and reward numbers moved
 * to Loyalty → Results (UX audit Step 13); `loyalty` only adds a link there.
 */
export function GuestSection({
  summary,
  previous,
  vsLabel,
  branchId,
  branchHref,
  loyalty,
}: {
  summary: GuestSummary
  previous: GuestSummary | null
  vsLabel: string
  branchId: string | null
  branchHref: (branchId: string | null) => string
  /** The loyalty engine is on: link to its numbers. */
  loyalty: boolean
}) {
  const t = summary.totals
  const p = previous?.totals
  const busiest = topSlots(summary.peak)
  const branchName =
    summary.branches.find((b) => b.id === branchId)?.name ?? (summary.scoped && summary.branches.length === 1 ? summary.branches[0]!.name : undefined)
  const where = branchName ?? (summary.scoped ? "your branches" : "all branches")

  return (
    <section aria-labelledby="guests-heading" className="mt-10 space-y-4">
      <div>
        <h2 id="guests-heading" className="font-heading text-xl font-bold tracking-tight">
          Guests
        </h2>
        <p className="text-sm text-muted-foreground">
          Guests with a Mooko profile who opened your page or card, or got a stamp. Each guest counts once a day.
          {loyalty ? (
            <>
              {" "}
              Stamps and rewards are on{" "}
              <Link href="/dashboard/loyalty?tab=results" className="font-medium text-foreground underline underline-offset-2">
                Loyalty → Results
              </Link>
              .
            </>
          ) : null}
        </p>
      </div>

      {summary.branches.length > 1 ? (
        <nav aria-label="Branch" className={cn(SEGMENTED_TRACK, "flex-wrap")}>
          <Link href={branchHref(null)} aria-current={branchId === null ? "page" : undefined} className={segmentClass(branchId === null, BRANCH_SEGMENT)}>
            <span className="truncate">{summary.scoped ? "Your branches" : "All branches"}</span>
          </Link>
          {summary.branches.map((b) => (
            <Link key={b.id} href={branchHref(b.id)} aria-current={branchId === b.id ? "page" : undefined} className={segmentClass(branchId === b.id, BRANCH_SEGMENT)}>
              <span className="truncate">{b.name}</span>
            </Link>
          ))}
        </nav>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarClockIcon className="size-4" aria-hidden /> Today
          </CardTitle>
          <CardDescription>So far today at {where}.</CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="rounded-xl bg-muted p-3 text-center">
            <dt className="text-xs text-muted-foreground">Guest visits</dt>
            <dd className="font-heading text-2xl font-bold tabular-nums">{summary.today.visits.toLocaleString("en-PK")}</dd>
          </dl>
        </CardContent>
      </Card>

      <div aria-label="Guest totals" role="group" className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <StatTile
          highlight
          icon={UsersRoundIcon}
          label="Guest visits"
          value={t.visits}
          change={change(t.visits, p?.visits)}
          changeLabel={vsLabel}
          spark={summary.series.map((s) => s.visits)}
        />
        <StatTile
          icon={UserPlusIcon}
          label="New guests"
          value={t.newCustomers}
          change={change(t.newCustomers, p?.newCustomers)}
          changeLabel={vsLabel}
        />
        <StatTile
          icon={RepeatIcon}
          label="Returning guests"
          value={t.returningCustomers}
          change={change(t.returningCustomers, p?.returningCustomers)}
          changeLabel={vsLabel}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Guest visits per day</CardTitle>
            <CardDescription>At {where}.</CardDescription>
          </CardHeader>
          <CardContent>
            <LineChart label="Guest visits per day" unit="visits" points={summary.series.map((s) => ({ day: s.day, value: s.visits }))} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Busiest times</CardTitle>
            <CardDescription>
              {busiest.length
                ? `Busiest: ${busiest.map((s) => `${DAY_NAMES[s.dow - 1]} ${hourLabel(s.hour)}`).join(", ")}.`
                : "No guest visits in this period yet."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <PeakHours cells={summary.peak} />
          </CardContent>
        </Card>
      </div>
    </section>
  )
}
