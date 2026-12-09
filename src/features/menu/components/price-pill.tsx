import { cn } from "cn"
import { formatMoney } from "@/lib/money"
import { itemPriceLabel } from "../format"
import type { MenuItem } from "../queries"

/**
 * Price as a black pill with lime text (dashboard and guest menu). Sold out: grey and struck
 * through, so it never reads as orderable. With a discount, the regular price follows the pill,
 * struck through (number only: the pill already says the currency).
 */
export function PricePill({
  item,
  size = "sm",
  saving = false,
  className,
  pillClassName,
  savingClassName,
}: {
  item: Pick<MenuItem, "priceMinor" | "currency" | "isAvailable"> & Partial<Pick<MenuItem, "regularPriceMinor">>
  size?: "sm" | "lg"
  /** Guest menu: a lime "−20%" badge after the regular price. */
  saving?: boolean
  /** Placement/layout classes for the whole price (pill + regular price). */
  className?: string
  /** Classes for the black pill itself (padding etc.). */
  pillClassName?: string
  /** Classes for the "−20%" tag (e.g. a breakpoint where it shows). */
  savingClassName?: string
}) {
  const regular = item.regularPriceMinor && item.regularPriceMinor > item.priceMinor ? item.regularPriceMinor : null
  const pill = (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full font-heading font-bold whitespace-nowrap tabular-nums",
        size === "lg" ? "px-3.5 py-1 text-lg" : "px-2.5 py-0.5 text-sm",
        item.isAvailable ? "bg-brand-black text-brand-lime" : "bg-muted text-muted-foreground line-through",
        pillClassName,
        !regular && className,
      )}
    >
      {itemPriceLabel(item)}
    </span>
  )
  if (!regular) return pill
  // Whole percent, rounded. Integer math: 1 - 1156/1445 is 0.1999… in floating point.
  const percent = Math.round(((regular - item.priceMinor) * 100) / regular)
  return (
    <span className={cn("inline-flex shrink-0 flex-wrap items-center gap-x-1.5 gap-y-1", className)}>
      {pill}
      <span className="sr-only">, regular price </span>
      <s
        className={cn(
          "font-medium whitespace-nowrap text-muted-foreground tabular-nums",
          size === "lg" ? "text-base" : "text-xs",
        )}
      >
        {formatMoney(regular, item.currency).replace(/^[A-Z]{3}\s*/, "")}
      </s>
      {saving && item.isAvailable && percent >= 1 ? (
        <span
          className={cn(
            "rounded-full bg-brand-lime px-2 font-semibold whitespace-nowrap text-brand-black tabular-nums",
            size === "lg" ? "py-0.5 text-sm" : "text-xs leading-5",
            savingClassName,
          )}
        >
          <span aria-hidden>−{percent}%</span>
          <span className="sr-only">, {percent}% off</span>
        </span>
      ) : null}
    </span>
  )
}
