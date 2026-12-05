import { cn } from "cn"
import { itemPriceLabel } from "../format"
import type { MenuItem } from "../queries"

/**
 * Price as a black pill with lime text (dashboard and guest menu). Sold out: grey and struck
 * through, so it never reads as orderable.
 */
export function PricePill({
  item,
  size = "sm",
  className,
}: {
  item: Pick<MenuItem, "priceMinor" | "currency" | "isAvailable">
  size?: "sm" | "lg"
  className?: string
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full font-heading font-bold whitespace-nowrap tabular-nums",
        size === "lg" ? "px-3.5 py-1 text-lg" : "px-2.5 py-0.5 text-sm",
        item.isAvailable ? "bg-brand-black text-brand-lime" : "bg-muted text-muted-foreground line-through",
        className,
      )}
    >
      {itemPriceLabel(item)}
    </span>
  )
}
