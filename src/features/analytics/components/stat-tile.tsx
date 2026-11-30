import { InfoIcon } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

function compact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`
  if (n >= 10_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`
  return n.toLocaleString("en-PK")
}

/** Headline number + label; the definition is one tap away (and in the page footer). */
export function StatTile({
  label,
  value,
  definition,
  suffix,
}: {
  label: string
  value: number | string | null
  definition: string
  suffix?: string
}) {
  const display = value === null ? "—" : typeof value === "number" ? compact(value) : value
  return (
    <Card className="gap-0 py-4">
      <CardContent className="px-4">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm text-muted-foreground">{label}</p>
          <Tooltip>
            <TooltipTrigger
              className="-m-2 grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted"
              aria-label={`What is "${label}"?`}
            >
              <InfoIcon className="size-3.5" aria-hidden />
            </TooltipTrigger>
            <TooltipContent className="max-w-64">{definition}</TooltipContent>
          </Tooltip>
        </div>
        <p className="mt-1 font-heading text-2xl font-bold tabular-nums">
          {display}
          {suffix && value !== null ? <span className="text-base font-semibold text-muted-foreground">{suffix}</span> : null}
        </p>
      </CardContent>
    </Card>
  )
}
