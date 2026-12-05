"use client"

import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { cldUrl } from "@/lib/cloudinary-url"
import { formatMoney } from "@/lib/money"
import { itemPriceLabel } from "../../format"
import type { MenuItem } from "../../queries"

/** Menu item details: large image, name, description, price, availability. No ordering. */
export function ItemSheet({ item, onOpenChange }: { item: MenuItem | null; onOpenChange: (open: boolean) => void }) {
  return (
    <Sheet open={item !== null} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="safe-pb mx-auto max-h-[92dvh] max-w-xl gap-0 overflow-y-auto rounded-t-3xl p-0">
        {item ? (
          <>
            {item.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- Cloudinary-sized image
              <img
                src={cldUrl(item.imageUrl, { width: 900, height: 600 })}
                srcSet={`${cldUrl(item.imageUrl, { width: 600, height: 400 })} 600w, ${cldUrl(item.imageUrl, { width: 900, height: 600 })} 900w`}
                sizes="(min-width: 640px) 576px, 100vw"
                alt={item.name}
                className="h-56 w-full bg-muted object-cover sm:h-72"
              />
            ) : null}
            <SheetHeader className={cn("flex-row items-start justify-between gap-4 px-6 pt-6", !item.imageUrl && "pt-14")}>
              <SheetTitle className="text-xl font-bold">{item.name}</SheetTitle>
              <SheetDescription className="shrink-0 font-heading text-xl font-bold text-foreground tabular-nums">
                {itemPriceLabel(item)}
              </SheetDescription>
            </SheetHeader>
            <div className="space-y-4 px-6 pb-2">
              {item.description ? (
                <p className="leading-relaxed whitespace-pre-line text-muted-foreground">{item.description}</p>
              ) : null}
              {item.variants.length ? (
                <section aria-label="Sizes and prices" className="rounded-2xl border">
                  <ul className="divide-y">
                    {item.variants.map((v) => (
                      <li key={v.label} className="flex min-h-12 items-center justify-between gap-3 px-4 text-sm">
                        <span className="font-medium break-words">{v.label}</span>
                        <span className="shrink-0 font-heading font-semibold tabular-nums">
                          {formatMoney(v.priceMinor, item.currency)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
              {item.servingSize || item.prepMinutes || item.caloriesKcal !== null ? (
                <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,7rem),1fr))] gap-2 text-sm">
                  {item.servingSize ? (
                    <div className="rounded-xl bg-muted/60 px-3 py-2">
                      <dt className="text-xs text-muted-foreground">Serving</dt>
                      <dd className="font-medium break-words">{item.servingSize}</dd>
                    </div>
                  ) : null}
                  {item.prepMinutes ? (
                    <div className="rounded-xl bg-muted/60 px-3 py-2">
                      <dt className="text-xs text-muted-foreground">Ready in</dt>
                      <dd className="font-medium tabular-nums">~{item.prepMinutes} min</dd>
                    </div>
                  ) : null}
                  {item.caloriesKcal !== null ? (
                    <div className="rounded-xl bg-muted/60 px-3 py-2">
                      <dt className="text-xs text-muted-foreground">Calories</dt>
                      <dd className="font-medium tabular-nums">{item.caloriesKcal.toLocaleString("en")} kcal</dd>
                    </div>
                  ) : null}
                </dl>
              ) : null}
              <div className="flex items-center justify-end border-t pt-4">
                {item.isAvailable ? (
                  <span className="rounded-full bg-success/10 px-3 py-1 text-xs font-semibold text-success">Available</span>
                ) : (
                  <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">Sold out</span>
                )}
              </div>
            </div>
            <SheetFooter className="px-6 pb-6">
              <SheetClose asChild>
                <Button variant="outline" size="lg" className="h-12 w-full">
                  Done
                </Button>
              </SheetClose>
            </SheetFooter>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  )
}
