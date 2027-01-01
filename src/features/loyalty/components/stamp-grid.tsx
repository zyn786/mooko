import type { CSSProperties } from "react"
import { CoffeeIcon, GiftIcon } from "lucide-react"
import { cn } from "cn"
import { stampColumns } from "../card-snapshot"

/**
 * The stamps on the black card, the same on the card page and the restaurant page. The gift at the end
 * is gold, the next stamp to earn is outlined. With `onSelect` each stamp can be tapped for its details.
 */
export function StampGrid({
  filled,
  total,
  selected = null,
  onSelect,
}: {
  filled: number
  total: number
  selected?: number | null
  onSelect?: (index: number) => void
}) {
  return (
    <div
      role={onSelect ? "group" : "img"}
      aria-label={`${filled} of ${total} stamps collected`}
      className="mx-auto grid w-full max-w-lg gap-3"
      style={{ gridTemplateColumns: `repeat(${stampColumns(total)}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: total }, (_, i) => {
        const on = i < filled
        const last = i === total - 1
        const look = {
          style: { "--i": i } as CSSProperties,
          className: cn(
            "grid aspect-square place-items-center rounded-full border text-[0.8125rem] font-medium tabular-nums [&_svg]:size-5",
            last
              ? on
                ? "pop border-reward bg-reward text-brand-black"
                : "border-reward bg-reward/15 text-reward"
              : on
                ? "pop border-brand-lime bg-brand-lime text-brand-black"
                : i === filled
                  ? "border-brand-lime text-brand-lime"
                  : "border-dashed border-white/30 text-white/70",
            onSelect && "pressable focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-lime",
            selected === i && "ring-2 ring-white ring-offset-2 ring-offset-brand-black",
          ),
          children: last ? <GiftIcon aria-hidden /> : on ? <CoffeeIcon aria-hidden /> : i + 1,
        }
        return onSelect ? (
          <button
            key={i}
            type="button"
            aria-pressed={selected === i}
            aria-label={on ? `Stamp ${i + 1}, collected` : last ? `Reward, stamp ${total}` : `Stamp ${i + 1}, empty`}
            onClick={() => onSelect(i)}
            {...look}
          />
        ) : (
          <span key={i} aria-hidden {...look} />
        )
      })}
    </div>
  )
}
