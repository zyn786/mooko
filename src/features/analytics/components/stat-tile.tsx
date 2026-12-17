import { InfoIcon, type LucideIcon } from "lucide-react"
import { cn } from "cn"
import { Card, CardContent } from "@/components/ui/card"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

function compact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`
  if (n >= 10_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`
  return n.toLocaleString("en-PK")
}

/** Tiny trend line under the number. Decorative: the full chart and daily table carry the data. */
function Sparkline({ values, highlight }: { values: number[]; highlight: boolean }) {
  if (values.length < 2) return null
  const max = Math.max(1, ...values)
  const step = 100 / (values.length - 1)
  const pts = values.map((v, i) => `${(i * step).toFixed(2)},${(22 - (v / max) * 20).toFixed(2)}`)
  return (
    <svg aria-hidden viewBox="0 0 100 24" preserveAspectRatio="none" className="mt-2 h-5 w-full overflow-visible sm:mt-3 sm:h-6">
      <polygon points={`0,24 ${pts.join(" ")} 100,24`} className={highlight ? "fill-brand-black/10" : "fill-brand-lime/40"} />
      <polyline
        points={pts.join(" ")}
        fill="none"
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
        className={highlight ? "stroke-brand-black" : "stroke-brand-lime-strong"}
      />
    </svg>
  )
}

/**
 * Headline number + label. With `definition`, an info button shows it (Super Admin); the owner's
 * Analytics page leaves it out and lists every definition once, in "What the numbers mean".
 */
export function StatTile({
  label,
  value,
  definition,
  suffix,
  change,
  changeLabel = "vs previous period",
  icon: Icon,
  spark,
  highlight = false,
}: {
  label: string
  value: number | string | null
  definition?: string
  suffix?: string
  /** Percent change vs a previous period; null = no baseline (hidden). */
  change?: number | null
  changeLabel?: string
  icon?: LucideIcon
  /** Daily values for the sparkline. */
  spark?: number[]
  /** Lime treatment for the lead metric. */
  highlight?: boolean
}) {
  const display = value === null ? "—" : typeof value === "number" ? compact(value) : value
  return (
    <Card className={cn("h-full gap-0 py-3 sm:py-4", highlight && "bg-brand-lime ring-brand-lime-strong/40")}>
      <CardContent className="flex h-full flex-col px-3 sm:px-4">
        <div className="flex items-start justify-between gap-2">
          <span className="flex min-w-0 items-center gap-2">
            {Icon ? (
              <span
                className={cn(
                  "hidden size-7 shrink-0 place-items-center rounded-lg sm:grid",
                  highlight ? "bg-brand-black text-brand-lime" : "bg-muted text-foreground",
                )}
              >
                <Icon className="size-3.5" aria-hidden />
              </span>
            ) : null}
            <span className={cn("text-sm leading-tight", highlight ? "text-brand-black/75" : "text-muted-foreground")}>
              {label}
            </span>
          </span>
          {definition ? (
          <Tooltip>
            <TooltipTrigger
              className={cn(
                "relative hit-target -m-2 grid size-8 shrink-0 place-items-center rounded-full",
                highlight ? "text-brand-black/60 hover:bg-black/5" : "text-muted-foreground hover:bg-muted",
              )}
              aria-label={`What is "${label}"?`}
            >
              <InfoIcon className="size-3.5" aria-hidden />
            </TooltipTrigger>
            <TooltipContent className="max-w-64">{definition}</TooltipContent>
          </Tooltip>
          ) : null}
        </div>
        <p className="mt-2 font-heading text-2xl font-extrabold sm:mt-3 sm:text-3xl tracking-tight tabular-nums">
          {display}
          {suffix && value !== null ? (
            <span className={cn("ml-1 text-base font-semibold", highlight ? "text-brand-black/60" : "text-muted-foreground")}>
              {suffix}
            </span>
          ) : null}
        </p>
        {change != null ? (
          <span className={cn("mt-1 text-xs", highlight ? "text-brand-black/70" : "text-muted-foreground")}>
            <span
              className={cn(
                "mr-1 inline-flex rounded-full px-1.5 py-0.5 font-semibold tabular-nums",
                change > 0
                  ? highlight
                    ? "bg-brand-black text-brand-lime"
                    : "bg-brand-lime text-brand-black"
                  : change < 0
                    ? "bg-red-50 text-red-700"
                    : "bg-muted text-muted-foreground",
              )}
            >
              {change > 0 ? "↑" : change < 0 ? "↓" : "±"}
              {Math.abs(change)}%
            </span>
            {changeLabel}
          </span>
        ) : null}
        {spark ? (
          <div className="mt-auto">
            <Sparkline values={spark} highlight={highlight} />
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
