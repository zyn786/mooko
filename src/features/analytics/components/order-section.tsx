import { BanknoteIcon, ReceiptTextIcon, ShoppingBagIcon } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { OrderNumbers } from "@/lib/engines/analytics"
import { formatMoney } from "@/lib/money"
import { LineChart } from "./line-chart"
import type { Term } from "./metric-glossary"
import { StatTile } from "./stat-tile"

/** Definitions of the order numbers, for the page's "What the numbers mean". */
export const ORDER_TERMS: Term[] = [
  { term: "Paid revenue", definition: "The total of orders marked paid at the counter. Voided orders are taken out." },
  { term: "Paid orders", definition: "Orders marked paid, without voided ones." },
  { term: "Orders placed", definition: "Every order guests sent, including ones cancelled later." },
]

function change(now: number, before: number | undefined): number | null {
  if (before === undefined || before === 0) return null
  return Math.round(((now - before) / before) * 100)
}

/**
 * V2 table orders (M8): orders placed in the app and marked paid at the counter. Revenue counts
 * paid orders only, minus voided ones. Uses the same branch choice as the guest numbers.
 */
export function OrderSection({
  numbers,
  previous,
  vsLabel,
  where,
}: {
  numbers: OrderNumbers
  previous: OrderNumbers | null
  vsLabel: string
  where: string
}) {
  const t = numbers.totals
  const p = previous?.totals
  const money = (minor: number) => formatMoney(minor, numbers.currency)
  const maxQty = Math.max(1, ...numbers.topItems.map((i) => i.qty))

  return (
    <section aria-labelledby="orders-heading" className="mt-10 space-y-4">
      <div>
        <h2 id="orders-heading" className="font-heading text-xl font-bold tracking-tight">
          Table orders
        </h2>
        <p className="text-sm text-muted-foreground">
          Orders guests placed from a table tag at {where}. Revenue counts orders marked paid, without voided ones.
        </p>
      </div>

      <div aria-label="Order totals" role="group" className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <StatTile
          highlight
          icon={BanknoteIcon}
          label="Paid revenue"
          value={money(t.revenueMinor)}
          change={change(t.revenueMinor, p?.revenueMinor)}
          changeLabel={vsLabel}
          spark={numbers.series.map((s) => s.revenueMinor)}
        />
        <StatTile
          icon={ReceiptTextIcon}
          label="Paid orders"
          value={t.paid}
          change={change(t.paid, p?.paid)}
          changeLabel={vsLabel}
          spark={numbers.series.map((s) => s.orders)}
        />
        <StatTile
          icon={ShoppingBagIcon}
          label="Orders placed"
          value={t.placed}
          change={change(t.placed, p?.placed)}
          changeLabel={vsLabel}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Paid orders per day</CardTitle>
            <CardDescription>
              Today so far: {numbers.today.paid.toLocaleString("en-PK")} paid · {money(numbers.today.revenueMinor)}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LineChart points={numbers.series.map((s) => ({ day: s.day, value: s.orders }))} label="Paid orders per day" unit="orders" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Top items</CardTitle>
            <CardDescription>Most ordered on paid orders in this period.</CardDescription>
          </CardHeader>
          <CardContent>
            {numbers.topItems.length ? (
              <ol className="space-y-3">
                {numbers.topItems.map((item, i) => (
                  <li key={item.menuItemId} className="space-y-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                      <span className="min-w-0 font-medium break-words">
                        {i + 1}. {item.name ?? "Removed item"}
                      </span>
                      <span className="shrink-0 tabular-nums text-muted-foreground">
                        {item.qty.toLocaleString("en-PK")} sold · {item.orders.toLocaleString("en-PK")}{" "}
                        {item.orders === 1 ? "order" : "orders"}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-muted" aria-hidden>
                      <div className="h-2 rounded-full bg-brand-black" style={{ width: `${(item.qty / maxQty) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-muted-foreground">No paid orders in this period yet.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  )
}
