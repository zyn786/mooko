import { formatMoney } from "@/lib/money"
import type { MenuItem } from "./queries"

type Priced = Pick<MenuItem, "priceMinor" | "currency" | "variants">
type Detailed = Pick<MenuItem, "servingSize" | "prepMinutes" | "caloriesKcal">

/** "PKR 650", or "from PKR 1,200" when the item comes in sizes (priceMinor is the cheapest). */
export function itemPriceLabel(item: Priced): string {
  const price = formatMoney(item.priceMinor, item.currency)
  return item.variants.length ? `from ${price}` : price
}

/** "Serves 2 · 15 min · 450 kcal" — only the parts that are set; null when none are. */
export function itemMetaLine(item: Detailed): string | null {
  const parts = [
    // A bare number ("2") reads as "Serves 2"; anything else is shown as typed.
    item.servingSize && /^\d+$/.test(item.servingSize.trim()) ? `Serves ${item.servingSize.trim()}` : item.servingSize,
    item.prepMinutes ? `${item.prepMinutes} min` : null,
    item.caloriesKcal !== null ? `${item.caloriesKcal.toLocaleString("en")} kcal` : null,
  ].filter(Boolean)
  return parts.length ? parts.join(" · ") : null
}
