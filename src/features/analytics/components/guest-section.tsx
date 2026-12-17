import Link from "next/link"
import { CalendarClockIcon, GiftIcon, RepeatIcon, StampIcon, TrophyIcon, UserPlusIcon, UsersRoundIcon } from "lucide-react"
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
export function guestTerms(summary: GuestSummary, loyalty: boolean): Term[] {
  const t = summary.totals
  return [
    {
      term: "Guest visits",
      definition: "Guests with a Mooko profile who opened your page or card, or got a stamp. Each guest counts once a day.",
    },
    { term: "New guests", definition: "Guests on their first visit to your restaurant." },
    { term: "Returning guests", definition: "Visits by guests who had been before." },
    ...(loyalty
      ? [
          { term: "Stamps earned", definition: "Stamps staff added to guests' loyalty cards." },
          { term: "Cards completed", definition: "Stamp cards that were filled and turned into a reward." },
          {
            term: "Rewards used",
            definition: `Rewards guests used at the counter. ${t.rewardsIssued.toLocaleString("en-PK")} ${t.rewardsIssued === 1 ? "reward was" : "rewards were"} given out in this period, including birthday and welcome perks.`,
          },
        ]
      : []),
  ]
}

function change(now: number, before: number | undefined): number | null {
  if (before === undefined || before === 0) return null
  return Math.round(((now - before) / before) * 100)
}

/**
 * V2 guest and loyalty numbers (M7): guests with a Mooko profile, from the analytics rollups.
 * Counts only, never people. Shown under the V1 numbers while V2_ANALYTICS is on.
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
  /** Show stamp and reward numbers (the loyalty engine is on). */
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
          Guests &amp; loyalty
        </h2>
        <p className="text-sm text-muted-foreground">
          Guests with a Mooko profile who opened your page or card, or got a stamp. Each guest counts once a day.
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
          <dl className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-muted p-3">
              <dt className="text-xs text-muted-foreground">Visits</dt>
              <dd className="font-heading text-2xl font-bold tabular-nums">{summary.today.visits.toLocaleString("en-PK")}</dd>
            </div>
            {loyalty ? (
              <>
                <div className="rounded-xl bg-muted p-3">
                  <dt className="text-xs text-muted-foreground">Stamps</dt>
                  <dd className="font-heading text-2xl font-bold tabular-nums">{summary.today.stampsEarned.toLocaleString("en-PK")}</dd>
                </div>
                <div className="rounded-xl bg-muted p-3">
                  <dt className="text-xs text-muted-foreground">Rewards used</dt>
                  <dd className="font-heading text-2xl font-bold tabular-nums">{summary.today.rewardsRedeemed.toLocaleString("en-PK")}</dd>
                </div>
              </>
            ) : null}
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
        {loyalty ? (
          <>
            <StatTile
              icon={StampIcon}
              label="Stamps earned"
              value={t.stampsEarned}
              change={change(t.stampsEarned, p?.stampsEarned)}
              changeLabel={vsLabel}
            />
            <StatTile
              icon={TrophyIcon}
              label="Cards completed"
              value={t.cardsCompleted}
              change={change(t.cardsCompleted, p?.cardsCompleted)}
              changeLabel={vsLabel}
            />
            <StatTile
              icon={GiftIcon}
              label="Rewards used"
              value={t.rewardsRedeemed}
              change={change(t.rewardsRedeemed, p?.rewardsRedeemed)}
              changeLabel={vsLabel}
            />
          </>
        ) : null}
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
