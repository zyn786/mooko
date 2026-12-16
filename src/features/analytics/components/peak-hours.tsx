import { cn } from "cn"

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
const HOURS = Array.from({ length: 24 }, (_, h) => h)

export function hourLabel(hour: number): string {
  const h = hour % 12 === 0 ? 12 : hour % 12
  return `${h} ${hour < 12 ? "am" : "pm"}`
}

/**
 * Visits by weekday and hour (restaurant time). Seven rows of 24 cells that shrink to fit, so
 * the grid never scrolls sideways at 320 px; the busiest slots are listed in words above it.
 */
export function PeakHours({ cells }: { cells: { dow: number; hour: number; visits: number }[] }) {
  const max = Math.max(1, ...cells.map((c) => c.visits))
  const at = new Map(cells.map((c) => [`${c.dow}:${c.hour}`, c.visits]))
  return (
    <figure className="space-y-2">
      <div role="table" aria-label="Visits by weekday and hour" className="grid grid-cols-[2rem_minmax(0,1fr)] gap-y-1">
        {DAYS.map((day, i) => (
          <div key={day} role="row" className="contents">
            <span role="rowheader" className="self-center text-xs text-muted-foreground">
              {day}
            </span>
            <span className="grid grid-cols-24 gap-px">
              {HOURS.map((hour) => {
                const v = at.get(`${i + 1}:${hour}`) ?? 0
                const level = v === 0 ? 0 : Math.ceil((v / max) * 4)
                return (
                  <span
                    key={hour}
                    role="cell"
                    title={`${day} ${hourLabel(hour)}: ${v} ${v === 1 ? "visit" : "visits"}`}
                    aria-label={v ? `${day} ${hourLabel(hour)}: ${v} ${v === 1 ? "visit" : "visits"}` : undefined}
                    className={cn(
                      "aspect-square min-h-2 rounded-[2px]",
                      level === 0 && "bg-muted",
                      level === 1 && "bg-brand-lime/35",
                      level === 2 && "bg-brand-lime/70",
                      level === 3 && "bg-brand-lime",
                      level === 4 && "bg-brand-black",
                    )}
                  />
                )
              })}
            </span>
          </div>
        ))}
      </div>
      <figcaption className="grid grid-cols-[2rem_minmax(0,1fr)] text-xs text-muted-foreground">
        <span />
        <span className="flex justify-between">
          <span>12 am</span>
          <span>6 am</span>
          <span>12 pm</span>
          <span>6 pm</span>
          <span>11 pm</span>
        </span>
      </figcaption>
    </figure>
  )
}
