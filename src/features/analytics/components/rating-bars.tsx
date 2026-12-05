import { cn } from "cn"

/** Horizontal bars for the 1–5 star distribution. Bars ≤ 24px, 4px rounded data-end, value at the tip. */
export function RatingBars({ distribution }: { distribution: Record<1 | 2 | 3 | 4 | 5, number> }) {
  const total = Object.values(distribution).reduce((a, b) => a + b, 0)
  const max = Math.max(1, ...Object.values(distribution))
  return (
    <ul className="space-y-2" aria-label="Ratings distribution">
      {([5, 4, 3, 2, 1] as const).map((star) => {
        const n = distribution[star]
        const pct = total ? Math.round((n / total) * 100) : 0
        return (
          <li
            key={star}
            className="grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-2 text-sm sm:grid-cols-[3rem_minmax(0,1fr)_auto] sm:gap-3"
          >
            <span className="text-muted-foreground">{star} ★</span>
            <span className="relative h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden>
              {n > 0 ? (
                <span
                  className={cn(
                    "absolute inset-y-0 left-0 rounded-full",
                    star >= 4 ? "bg-brand-lime-strong" : "bg-brand-black/35",
                  )}
                  style={{ width: `${(n / max) * 100}%`, minWidth: 4 }}
                />
              ) : null}
            </span>
            <span className="min-w-[4.5rem] text-right whitespace-nowrap tabular-nums">
              {n.toLocaleString("en-PK")}
              <span className="text-muted-foreground"> ({pct}%)</span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}
