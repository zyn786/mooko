import { EyeOffIcon, StarIcon, UtensilsIcon } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getMenuForDashboard } from "@/features/menu/queries"
import { cldUrl } from "@/lib/cloudinary-url"
import { formatMoney } from "@/lib/money"

function Flag({ children, tone = "muted" }: { children: React.ReactNode; tone?: "muted" | "warn" | "lime" }) {
  const cls =
    tone === "warn" ? "bg-amber-100 text-amber-900" : tone === "lime" ? "bg-brand-lime text-brand-black" : "bg-muted text-muted-foreground"
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${cls}`}>{children}</span>
}

/** The restaurant's menu as the owner manages it (hidden and sold-out items included), read-only. */
export async function MenuTab({ restaurantId }: { restaurantId: string }) {
  const menu = await getMenuForDashboard(restaurantId)
  const items = menu.categories.reduce((n, c) => n + c.items.length, 0)

  if (!menu.categories.length) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed bg-white px-4 py-12 text-center">
        <UtensilsIcon className="size-6 text-muted-foreground" aria-hidden />
        <p className="text-sm text-muted-foreground">No menu yet.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {menu.categories.length} {menu.categories.length === 1 ? "category" : "categories"} · {items}{" "}
        {items === 1 ? "item" : "items"}
      </p>
      {/* grid-cols-1 (minmax(0,1fr)): an implicit auto column grew to long item names, 465px at 390. */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {menu.categories.map((c) => (
          <Card key={c.id}>
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center gap-2">
                {c.name}
                <span className="text-sm font-medium text-muted-foreground tabular-nums">{c.items.length}</span>
                {!c.isVisible ? (
                  <Flag>
                    <EyeOffIcon className="size-3" aria-hidden /> Hidden
                  </Flag>
                ) : null}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {c.items.length ? (
                <ul className="divide-y">
                  {c.items.map((item) => (
                    <li key={item.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                      {item.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element -- Cloudinary already resizes it.
                        <img
                          src={cldUrl(item.imageUrl, { width: 96, height: 96 })}
                          alt=""
                          className="size-11 shrink-0 rounded-lg bg-muted object-cover"
                        />
                      ) : (
                        <span aria-hidden className="size-11 shrink-0 rounded-lg bg-muted" />
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{item.name}</span>
                        <span className="mt-0.5 flex flex-wrap gap-1">
                          {!item.isVisible ? <Flag>Hidden</Flag> : null}
                          {!item.isAvailable ? <Flag tone="warn">Sold out</Flag> : null}
                          {item.isFeatured ? (
                            <Flag tone="lime">
                              <StarIcon className="size-3" aria-hidden /> Featured
                            </Flag>
                          ) : null}
                          {item.variants.length ? <Flag>{item.variants.length} sizes</Flag> : null}
                        </span>
                      </span>
                      <span className="shrink-0 text-right text-sm font-semibold tabular-nums">
                        {item.variants.length ? <span className="block text-xs font-normal text-muted-foreground">from</span> : null}
                        {formatMoney(item.priceMinor, item.currency)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No items.</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
