import { formatMoney } from "@/lib/money"
import type { MenuItem } from "./queries"

type Priced = Pick<MenuItem, "priceMinor" | "currency">
type Detailed = Pick<MenuItem, "servingSize" | "prepMinutes" | "caloriesKcal">

/**
 * "PKR 650". Sizes are hidden in the UI for now (the backend still stores them); an item that
 * still has sizes shows its price_minor, which is the cheapest size.
 */
export function itemPriceLabel(item: Priced): string {
  return formatMoney(item.priceMinor, item.currency)
}

/** "42 dishes · 8 categories" (singulars handled). */
export function menuCountLine(dishes: number, categories: number): string {
  const d = `${dishes} ${dishes === 1 ? "dish" : "dishes"}`
  return categories > 1 ? `${d} · ${categories} categories` : d
}

/** A bare number ("2") reads as "Serves 2"; anything else ("250 ml") is shown as typed. */
export function servingLabel(servingSize: string | null): string | null {
  const value = servingSize?.trim()
  if (!value) return null
  return /^\d+$/.test(value) ? `Serves ${value}` : value
}

/** "Serves 2 · 15 min · 450 kcal" — only the parts that are set; null when none are. */
export function itemMetaLine(item: Detailed): string | null {
  const parts = [
    servingLabel(item.servingSize),
    item.prepMinutes ? `${item.prepMinutes} min` : null,
    item.caloriesKcal !== null ? `${item.caloriesKcal.toLocaleString("en")} kcal` : null,
  ].filter(Boolean)
  return parts.length ? parts.join(" · ") : null
}
