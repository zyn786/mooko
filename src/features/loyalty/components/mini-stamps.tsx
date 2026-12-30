import type { CSSProperties } from "react"
import { CoffeeIcon, GiftIcon } from "lucide-react"
import { cn } from "cn"

/** The card at a glance, on black: all on one line up to 8, longer cards in even lines. Decorative: say the count in words. */
export function MiniStamps({ stamps, total }: { stamps: number; total: number }) {
  const columns = Math.ceil(total / Math.ceil(total / 8))
  return (
    <span aria-hidden className="grid justify-between gap-y-2" style={{ gridTemplateColumns: `repeat(${columns}, 1.75rem)` }}>
      {Array.from({ length: total }, (_, i) => {
        const on = i < stamps
        const last = i === total - 1
        return (
          <span
            key={i}
            style={{ "--i": i } as CSSProperties}
            className={cn(
              "grid size-7 place-items-center rounded-full border [&_svg]:size-3.5",
              on
                ? "pop border-brand-lime bg-brand-lime text-brand-black"
                : last
                  ? "border-brand-lime text-brand-lime"
                  : "border-dashed border-white/30",
            )}
          >
            {last ? <GiftIcon /> : on ? <CoffeeIcon /> : null}
          </span>
        )
      })}
    </span>
  )
}
