import { Fragment, type CSSProperties } from "react"
import { CoffeeIcon, GiftIcon } from "lucide-react"
import { cn } from "cn"

/**
 * The card at a glance, on black: a path that fills up towards the gift. All on one line up to 8,
 * longer cards in even lines. The next stamp to earn is lit; the gift is the one warm colour, so the
 * eye ends there. Decorative: say the count in words.
 */
export function MiniStamps({ stamps, total }: { stamps: number; total: number }) {
  const columns = Math.ceil(total / Math.ceil(total / 8))
  const rows = Array.from({ length: Math.ceil(total / columns) }, (_, r) => Array.from({ length: columns }, (_, c) => r * columns + c))
  // 6 large ones still fit beside each other on a 320px phone.
  const size = columns <= 6 ? "size-9 [&_svg]:size-4.5" : "size-7 [&_svg]:size-3.5"
  return (
    <span aria-hidden className="grid gap-y-2.5">
      {rows.map((row) => (
        <span key={row[0]} className="flex items-center">
          {row.map((i, c) => {
            const on = i < stamps
            const last = i === total - 1
            return (
              <Fragment key={i}>
                {c ? (
                  <span className={cn("h-1 min-w-0.5 flex-1", i >= total ? "invisible" : on ? "bg-brand-lime" : "bg-white/15")} />
                ) : null}
                <span
                  style={{ "--i": i } as CSSProperties}
                  className={cn(
                    "grid shrink-0 place-items-center rounded-full border-2",
                    size,
                    i >= total
                      ? "invisible"
                      : last
                        ? on
                          ? "pop border-reward bg-reward text-brand-black"
                          : "border-reward bg-reward/15 text-reward"
                        : on
                          ? "pop border-brand-lime bg-brand-lime text-brand-black"
                          : i === stamps
                            ? "border-brand-lime bg-brand-lime/15 text-brand-lime"
                            : "border-white/15 bg-white/5 text-white/35",
                  )}
                >
                  {last ? <GiftIcon /> : <CoffeeIcon />}
                </span>
              </Fragment>
            )
          })}
        </span>
      ))}
    </span>
  )
}
