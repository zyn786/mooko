"use client"

import { UtensilsIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { cldUrl } from "@/lib/cloudinary-url"
import { formatMoney } from "@/lib/money"
import type { MenuItem } from "../../queries"

/** Menu item details: large image, name, description, price, availability. No ordering. */
export function ItemSheet({ item, onOpenChange }: { item: MenuItem | null; onOpenChange: (open: boolean) => void }) {
  return (
    <Sheet open={item !== null} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="safe-pb mx-auto max-h-[92dvh] max-w-xl gap-0 overflow-y-auto rounded-t-[28px] p-0">
        {item ? (
          <>
            {item.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- Cloudinary-sized image
              <img
                src={cldUrl(item.imageUrl, { width: 900, height: 600 })}
                srcSet={`${cldUrl(item.imageUrl, { width: 600, height: 400 })} 600w, ${cldUrl(item.imageUrl, { width: 900, height: 600 })} 900w`}
                sizes="(min-width: 640px) 576px, 100vw"
                alt={item.name}
                className="aspect-[3/2] w-full rounded-t-3xl object-cover"
              />
            ) : (
              <div className="grid aspect-[3/1] w-full place-items-center rounded-t-3xl bg-muted">
                <UtensilsIcon className="size-8 text-muted-foreground" aria-hidden />
              </div>
            )}
            <SheetHeader className="px-5 pt-5">
              <SheetTitle className="text-2xl font-bold">{item.name}</SheetTitle>
              <SheetDescription className="text-xl font-semibold text-foreground">
                {formatMoney(item.priceMinor, item.currency)}
              </SheetDescription>
            </SheetHeader>
            <div className="space-y-3 px-5 pb-2">
              {!item.isAvailable ? (
                <p className="inline-flex rounded-full bg-muted px-3 py-1 text-sm font-medium text-muted-foreground">
                  Sold out
                </p>
              ) : null}
              {item.description ? (
                <p className="leading-relaxed whitespace-pre-line text-muted-foreground">{item.description}</p>
              ) : null}
            </div>
            <SheetFooter className="px-5 pb-6">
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
