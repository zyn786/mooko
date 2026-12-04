import { StarIcon } from "lucide-react"
/** Horizontal bars for the 1–5 star distribution. Bars ≤ 24px, rounded-lg data-end, value at the tip. */
export function RatingBars({ distribution }: { distribution: Record<1 | 2 | 3 | 4 | 5, number> }) {
  const total = Object.values(distribution).reduce((a, b) => a + b, 0)
  const max = Math.max(1, ...Object.values(distribution))
  return (
    <ul className="space-y-2" aria-label="Ratings distribution">
      {([5, 4, 3, 2, 1] as const).map((star) => {
        const n = distribution[star]
        const pct = total ? Math.round((n / total) * 100) : 0
        return (
          <li key={star} className="grid grid-cols-[3rem_1fr_4.5rem] items-center gap-3 text-sm">
            <span className="inline-flex items-center gap-1 text-muted-foreground tabular-nums">
              {star} <StarIcon className="size-3.5 fill-current" aria-label="stars" />
            </span>
            <span className="relative h-4" aria-hidden>
              {n > 0 ? (
                <span
                  className="absolute inset-y-0 left-0 rounded-r bg-brand-black"
                  style={{ width: `${(n / max) * 100}%`, minWidth: 4 }}
                />
              ) : null}
            </span>
            <span className="text-right tabular-nums">
              {n.toLocaleString("en-PK")}
              <span className="text-muted-foreground"> ({pct}%)</span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}
