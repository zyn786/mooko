import Link from "next/link"
import { GiftIcon, PackageOpenIcon, StampIcon, TrophyIcon } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { MetricGlossary } from "@/features/analytics/components/metric-glossary"
import { StatTile } from "@/features/analytics/components/stat-tile"
import { percentChange, previousRange, resolveRange } from "@/features/analytics/range"
import { getGuestSummary } from "@/lib/engines/analytics"

const change = (now: number, before: number | undefined) => (before === undefined ? null : percentChange(now, before))

/**
 * Loyalty → Results (UX audit Step 13): stamp and reward numbers, moved off Analytics. Last 30 days
 * at all branches, compared with the 30 days before, plus today so far. From the V2 analytics rollups.
 */
export async function LoyaltyResults({ restaurantId, timezone }: { restaurantId: string; timezone: string }) {
  const range = resolveRange({ range: "30" }, timezone)
  const [now, before] = await Promise.all([
    getGuestSummary(restaurantId, range, null),
    getGuestSummary(restaurantId, previousRange(range), null),
  ])
  if (!now.ok) {
    return <p className="rounded-2xl border bg-white p-5 text-sm text-muted-foreground">Results aren&apos;t available right now.</p>
  }
  const s = now.data
  const t = s.totals
  const p = before.ok ? before.data.totals : undefined
  const vs = "vs the 30 days before"

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Today</CardTitle>
          <CardDescription>So far today at all branches.</CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded-xl bg-muted p-3">
              <dt className="text-xs text-muted-foreground">Stamps</dt>
              <dd className="font-heading text-2xl font-bold tabular-nums">{s.today.stampsEarned.toLocaleString("en-PK")}</dd>
            </div>
            <div className="rounded-xl bg-muted p-3">
              <dt className="text-xs text-muted-foreground">Rewards used</dt>
              <dd className="font-heading text-2xl font-bold tabular-nums">{s.today.rewardsRedeemed.toLocaleString("en-PK")}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <section aria-labelledby="loyalty-30" className="space-y-3">
        <h2 id="loyalty-30" className="px-1 text-[0.8125rem] font-semibold text-muted-foreground sm:text-sm">
          Last 30 days
        </h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatTile
            highlight
            icon={StampIcon}
            label="Stamps earned"
            value={t.stampsEarned}
            change={change(t.stampsEarned, p?.stampsEarned)}
            changeLabel={vs}
          />
          <StatTile
            icon={TrophyIcon}
            label="Cards completed"
            value={t.cardsCompleted}
            change={change(t.cardsCompleted, p?.cardsCompleted)}
            changeLabel={vs}
          />
          <StatTile
            icon={PackageOpenIcon}
            label="Rewards given"
            value={t.rewardsIssued}
            change={change(t.rewardsIssued, p?.rewardsIssued)}
            changeLabel={vs}
          />
          <StatTile
            icon={GiftIcon}
            label="Rewards used"
            value={t.rewardsRedeemed}
            change={change(t.rewardsRedeemed, p?.rewardsRedeemed)}
            changeLabel={vs}
          />
        </div>
      </section>

      <MetricGlossary
        terms={[
          { term: "Stamps earned", definition: "Stamps staff added to guests' loyalty cards." },
          { term: "Cards completed", definition: "Stamp cards that were filled and turned into a reward." },
          { term: "Rewards given", definition: "Rewards guests received: full cards plus birthday and welcome perks." },
          { term: "Rewards used", definition: "Rewards guests used at the counter." },
        ]}
      />
      <p className="px-1 text-sm text-muted-foreground">
        Guest visits, new and returning guests are on{" "}
        <Link href="/dashboard/analytics" className="font-medium text-foreground underline underline-offset-2">
          Analytics
        </Link>
        .
      </p>
    </div>
  )
}
