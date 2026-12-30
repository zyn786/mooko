import type { ReactNode } from "react"
import { HeartIcon, LeafIcon } from "lucide-react"
import { cn } from "cn"
import { formatMoney } from "@/lib/money"
import { FEATURED_BADGE_LABELS } from "../../featured"
import { itemPriceLabel } from "../../format"
import type { MenuItem } from "../../queries"
import { TAG_LABEL, TAG_SHORT } from "../../tags"
import { ChiliIcon } from "../tag-pills"

/* Pieces shared by the guest menu's cards, the dish sheet and "Help me choose". */

/** Whole percent off (integer math: 1 - 1156/1445 is 0.1999… in floating point). 0 = no discount. */
export function percentOff(item: Pick<MenuItem, "priceMinor" | "regularPriceMinor">) {
  const regular = item.regularPriceMinor
  if (!regular || regular <= item.priceMinor) return 0
  return Math.round(((regular - item.priceMinor) * 100) / regular)
}

/** "PKR 1,165" → ["PKR", "1,165"]. */
function splitMoney(label: string): [string, string] {
  const m = /^([A-Z]{3})\s*(.*)$/.exec(label)
  return m ? [m[1]!, m[2]!] : ["", label]
}

export function SoldOut({ className }: { className?: string }) {
  return (
    <span className={cn("rounded-full bg-brand-black px-2.5 py-0.5 text-xs font-semibold text-white", className)}>Sold out</span>
  )
}

/**
 * Price as plain text (small muted currency code), the struck regular price after it, and, with
 * `tag`, a lime "−20%" tag. Sold out: muted and struck through.
 */
export function Price({
  item,
  tag = false,
  large = false,
}: {
  item: Pick<MenuItem, "priceMinor" | "regularPriceMinor" | "currency" | "isAvailable">
  tag?: boolean
  large?: boolean
}) {
  const [currency, amount] = splitMoney(itemPriceLabel(item))
  const percent = percentOff(item)
  return (
    <span className="inline-flex shrink-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <span
        className={cn(
          "font-heading font-bold whitespace-nowrap tabular-nums",
          large ? "text-2xl" : "text-base",
          !item.isAvailable && "text-muted-foreground line-through",
        )}
      >
        <span className={cn("font-semibold tracking-wide text-muted-foreground", large ? "text-sm" : "text-xs")}>{currency}</span>{" "}
        {amount}
      </span>
      {percent ? (
        <>
          <span className="sr-only">, regular price </span>
          <s
            className={cn(
              "font-medium whitespace-nowrap text-muted-foreground tabular-nums",
              large ? "text-base" : "text-xs",
            )}
          >
            {splitMoney(formatMoney(item.regularPriceMinor!, item.currency))[1]}
          </s>
          {tag && item.isAvailable ? (
            <span className="rounded-full bg-brand-lime px-2 text-xs leading-5 font-semibold whitespace-nowrap text-brand-black tabular-nums">
              <span aria-hidden>−{percent}%</span>
              <span className="sr-only">, {percent}% off</span>
            </span>
          ) : null}
        </>
      ) : null}
    </span>
  )
}

function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium whitespace-nowrap text-foreground",
        className,
      )}
    >
      {children}
    </span>
  )
}

/** Sold out, discount, the owner's featured label and tags, in one row. Nothing when none apply. */
export function ItemBadges({
  item,
  discount,
  long = false,
  className,
}: {
  item: MenuItem
  /** False when the menu shows its single "N% off every item" banner. */
  discount: boolean
  long?: boolean
  className?: string
}) {
  const percent = discount && item.isAvailable ? percentOff(item) : 0
  if (item.isAvailable && !percent && !item.featuredBadge && !item.tags.length) return null
  return (
    <span className={cn("flex flex-wrap gap-1", className)}>
      {!item.isAvailable ? <SoldOut className="px-2 font-medium" /> : null}
      {percent ? <Badge className="bg-brand-lime text-brand-black">{percent}% off</Badge> : null}
      {item.featuredBadge ? <Badge>{FEATURED_BADGE_LABELS[item.featuredBadge]}</Badge> : null}
      {item.tags.map((t) => (
        <Badge key={t}>
          {t === "veg" ? <LeafIcon className="size-3" aria-hidden /> : null}
          {t === "spicy" ? <ChiliIcon className="size-3" /> : null}
          {long ? TAG_LABEL[t] : TAG_SHORT[t]}
        </Badge>
      ))}
    </span>
  )
}

/** 44px heart. The label stays the same and `aria-pressed` carries the state. */
export function FavouriteButton({
  item,
  on,
  onToggle,
  className,
}: {
  item: Pick<MenuItem, "id" | "name">
  on: boolean
  onToggle: (id: string) => void
  className?: string
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={`Favourite: ${item.name}`}
      onClick={() => onToggle(item.id)}
      className={cn("pressable grid size-11 shrink-0 place-items-center rounded-full", className)}
    >
      <span className="grid size-9 place-items-center rounded-full border bg-white">
        <HeartIcon className={cn("size-4", on && "fill-current")} aria-hidden />
      </span>
    </button>
  )
}
