import Link from "next/link"
import { MegaphoneIcon } from "lucide-react"
import { EmptyState, ForbiddenState } from "@/components/dashboard/page-states"
import { SCHEDULE_MAX_DAYS, localInputValue } from "@/lib/engines/notification/broadcast-core"
import { getAudienceSummary, getBroadcastOverview, getPushPublicKey } from "@/lib/engines/notification"
import { getEmailProvider } from "@/lib/mailer"
import { BroadcastComposer } from "./broadcast-composer"
import { BroadcastHistory } from "./broadcast-history"

/**
 * V2 broadcasts (M9): owners send a message to a segment of the guests who asked them for offers,
 * by notification and email; managers see what was sent. Lives on Loyalty → Messages (UX audit
 * Step 13), or on /dashboard/broadcasts while the loyalty engine is off.
 */
export async function BroadcastsPanel({
  restaurant,
  wide = true,
}: {
  restaurant: { id: string; name: string; timezone: string | null }
  /** Composer and history side by side from lg (the standalone page); stacked on Loyalty. */
  wide?: boolean
}) {
  const { id, name } = restaurant
  const timeZone = restaurant.timezone || "Asia/Karachi"
  const overview = await getBroadcastOverview(id)
  if (!overview) return <ForbiddenState />
  const full = overview.limit !== null && overview.used >= overview.limit
  const audience = overview.canSend ? await getAudienceSummary(id, timeZone) : null
  const now = new Date()

  return (
    <div className={wide ? "grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" : "space-y-8"}>
      <section aria-labelledby="new-broadcast" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="new-broadcast" className="font-heading text-lg font-semibold tracking-tight">
            New broadcast
          </h2>
          <p className="text-sm text-muted-foreground">
            {overview.limit === null
              ? `${overview.used} sent this month`
              : `${overview.used} of ${overview.limit} this month on your plan`}
          </p>
        </div>
        <p className="text-sm text-muted-foreground">
          News or an offer for guests who asked {name} for offers, as a notification or an email. At most 2 offers a week, never at
          night.
        </p>
        {!overview.canSend ? (
          <p className="rounded-2xl border bg-white p-5 text-sm text-muted-foreground">
            Only owners can send broadcasts. You can see what was sent below.
          </p>
        ) : full ? (
          <p role="status" className="rounded-2xl bg-brand-lime p-4 text-sm font-medium text-brand-black">
            You&apos;ve used this month&apos;s broadcasts on your plan.{" "}
            <Link href="/dashboard/settings/billing" className="underline underline-offset-4">
              Change your plan
            </Link>{" "}
            for more, or wait until next month.
          </p>
        ) : audience ? (
          <BroadcastComposer
            restaurantId={id}
            restaurantName={name}
            segments={audience.segments}
            counts={audience.counts}
            channels={{ push: getPushPublicKey() !== null, email: getEmailProvider() !== null }}
            minLocal={localInputValue(now, timeZone)}
            maxLocal={localInputValue(new Date(now.getTime() + SCHEDULE_MAX_DAYS * 24 * 60 * 60 * 1000), timeZone)}
          />
        ) : null}
      </section>
      <section aria-labelledby="sent-broadcasts" className="space-y-4">
        <h2 id="sent-broadcasts" className="font-heading text-lg font-semibold tracking-tight">
          Sent and scheduled
        </h2>
        {overview.items.length ? (
          <BroadcastHistory items={overview.items} timeZone={timeZone} canCancel={overview.canSend} now={now} />
        ) : (
          <div className="rounded-2xl border bg-white">
            <EmptyState
              icon={<MegaphoneIcon className="size-5" aria-hidden />}
              title="No broadcasts yet"
              body="Broadcasts you send or schedule show up here with how many guests got them."
            />
          </div>
        )}
      </section>
    </div>
  )
}
