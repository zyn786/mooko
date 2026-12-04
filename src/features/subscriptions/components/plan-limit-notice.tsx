import Link from "next/link"
import { ArrowRightIcon, GaugeIcon } from "lucide-react"
import { cn } from "cn"
import { formatLimit, limitNoun, limitState, type LimitKind, type Usage } from "../limits"

/**
 * Upgrade prompt at 80% (near) and 100% (full) of a plan limit. Renders nothing below 80%
 * or when unlimited. Only creating new items is ever blocked; this says so plainly.
 */
export function PlanLimitNotice({
  kind,
  usage,
  canUpgrade,
  className,
}: {
  kind: LimitKind
  usage: Usage | undefined
  /** Owners can open billing; others are told to ask the owner. */
  canUpgrade: boolean
  className?: string
}) {
  if (!usage || usage.limit === null) return null
  const state = limitState(usage)
  if (state === "ok") return null
  const { used, limit } = usage
  const full = state === "full"
  const pct = Math.min(100, Math.round((used / Math.max(1, limit)) * 100))
  const left = Math.max(0, limit - used)

  return (
    <section
      aria-label="Plan limit"
      className={cn(
        "flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:gap-4",
        full ? "bg-brand-black text-white" : "bg-amber-50 text-amber-950 ring-1 ring-amber-200",
        className,
      )}
    >
      <span
        className={cn(
          "hidden size-10 shrink-0 place-items-center rounded-xl sm:grid",
          full ? "bg-brand-lime text-brand-black" : "bg-white text-amber-700 ring-1 ring-amber-200",
        )}
        aria-hidden
      >
        <GaugeIcon className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">
          {full
            ? `You've used ${limit === 1 ? "the" : "all"} ${formatLimit(kind, limit)} on your plan`
            : `${left} ${limitNoun(kind, left)} left on your plan`}
        </p>
        <p className={cn("mt-0.5 text-sm", full ? "text-white/70" : "text-amber-900/80")}>
          {full
            ? `Everything you have keeps working. To add more ${limitNoun(kind, 2)}, ${canUpgrade ? "upgrade your plan" : "ask the owner to upgrade the plan"}.`
            : `You're using ${used} of ${limit}. ${canUpgrade ? "Upgrade any time for more room." : "The owner can upgrade for more room."}`}
        </p>
        <div
          className={cn("mt-2 h-1.5 overflow-hidden rounded-full", full ? "bg-white/15" : "bg-amber-200/70")}
          role="progressbar"
          aria-label={`${limitNoun(kind, 2)} used`}
          aria-valuemin={0}
          aria-valuemax={limit}
          aria-valuenow={Math.min(used, limit)}
        >
          <div className={cn("h-full rounded-full", full ? "bg-brand-lime" : "bg-amber-500")} style={{ width: `${pct}%` }} />
        </div>
      </div>
      {canUpgrade ? (
        <Link
          href="/dashboard/settings/billing"
          className={cn(
            "pressable inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full px-5 text-sm font-semibold",
            full ? "bg-brand-lime text-brand-black" : "bg-brand-black text-white",
          )}
        >
          Upgrade plan <ArrowRightIcon className="size-4" aria-hidden />
        </Link>
      ) : null}
    </section>
  )
}
