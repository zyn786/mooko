import { PlusIcon, UtensilsIcon } from "lucide-react"
import { cn } from "cn"
import { cldUrl } from "@/lib/cloudinary-url"
import { formatMoney } from "@/lib/money"
import type { MenuOrdering } from "../../ordering"
import type { MenuItem } from "../../queries"

/** A small square photo, or a plate icon. */
export function Thumb({ item, className }: { item: Pick<MenuItem, "imageUrl"> | undefined; className?: string }) {
  return (
    <span className={cn("grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-muted", className)}>
      {item?.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- Cloudinary-sized image
        <img
          src={cldUrl(item.imageUrl, { width: 128, height: 128 })}
          alt=""
          width={64}
          height={64}
          decoding="async"
          className="size-full object-cover"
        />
      ) : (
        <UtensilsIcon className="size-4 text-muted-foreground/60" aria-hidden />
      )}
    </span>
  )
}

export type QuickAdd = (item: MenuItem, from: Element) => void

/** Table orders: lime + (44px touch area), or how many are in the bag. Nothing on a menu to read. */
export function AddButton({
  item,
  ordering,
  onAdd,
  className,
}: {
  item: MenuItem
  ordering: MenuOrdering | undefined
  onAdd: QuickAdd
  className?: string
}) {
  if (!ordering || !item.isAvailable) return null
  const n = ordering.counts.get(item.id) ?? 0
  return (
    <button
      type="button"
      aria-label={`Add ${item.name}${n ? `, ${n} in your order` : ""}`}
      onClick={(e) => onAdd(item, e.currentTarget)}
      className={cn("z-10 grid size-11 shrink-0 place-items-center rounded-full", className)}
    >
      <span className="pressable grid size-9 place-items-center rounded-full bg-brand-lime text-[15px] font-semibold text-brand-black tabular-nums shadow-md">
        {n || <PlusIcon className="size-4" aria-hidden />}
      </span>
    </button>
  )
}

/** One dish on a single line: "Order again" and "Goes well with". */
export function MiniCard({
  item,
  ordering,
  onAdd,
  onSelect,
}: {
  item: MenuItem
  ordering: MenuOrdering | undefined
  onAdd: QuickAdd
  onSelect: (item: MenuItem) => void
}) {
  return (
    <li className="relative flex w-60 shrink-0 snap-start items-center gap-2.5 rounded-2xl border bg-white p-2 transition-colors hover:border-input">
      <Thumb item={item} />
      <span className="min-w-0 flex-1">
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => onSelect(item)}
          className="block w-full truncate text-left text-[13px] leading-[1.125rem] font-medium outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring"
        >
          {item.name}
        </button>
        <span className="block text-xs text-muted-foreground tabular-nums">{formatMoney(item.priceMinor, item.currency)}</span>
      </span>
      <AddButton item={item} ordering={ordering} onAdd={onAdd} className="relative -mr-1" />
    </li>
  )
}
