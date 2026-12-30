import type { ReactNode } from "react"
import { HeartIcon, LeafIcon } from "lucide-react"
import { cn } from "cn"
import { cheerMascot } from "@/components/mascot/engine"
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

export function SoldOut({ className }: { className?: string }) {
  return (
    <span className={cn("rounded-full bg-brand-black px-2.5 py-0.5 text-xs font-semibold text-white", className)}>Sold out</span>
  )
}

/** Price as plain text and the struck regular price after it. Sold out: muted and struck through. */
export function Price({
  item,
  large = false,
}: {
  item: Pick<MenuItem, "priceMinor" | "regularPriceMinor" | "currency" | "isAvailable">
  large?: boolean
}) {
  return (
    <span className="inline-flex shrink-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <span
        className={cn(
          "font-semibold whitespace-nowrap tabular-nums",
          large ? "text-lg" : "text-[15px]",
          !item.isAvailable && "text-muted-foreground line-through",
        )}
      >
        {itemPriceLabel(item)}
      </span>
      {percentOff(item) ? (
        <>
          <span className="sr-only">, regular price </span>
          <s className={cn("whitespace-nowrap text-muted-foreground tabular-nums", large ? "text-[15px]" : "text-[13px]")}>
            {formatMoney(item.regularPriceMinor!, item.currency)}
          </s>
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
  large = false,
  className,
}: {
  item: Pick<MenuItem, "id" | "name">
  on: boolean
  onToggle: (id: string) => void
  /** Fills the 44px, in the dish sheet. */
  large?: boolean
  className?: string
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={`Favourite: ${item.name}`}
      onClick={() => {
        onToggle(item.id)
        if (!on) cheerMascot("love", "heart")
      }}
      className={cn("pressable grid size-11 shrink-0 place-items-center rounded-full", className)}
    >
      <span className={cn("grid place-items-center rounded-full bg-white shadow-md", large ? "size-11" : "size-9")}>
        <HeartIcon className={cn(large ? "size-5" : "size-4", on && "fill-current")} aria-hidden />
      </span>
    </button>
  )
}
