"use client"

import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { cldUrl } from "@/lib/cloudinary-url"
import { FlameIcon, TimerIcon, UtensilsIcon, type LucideIcon } from "lucide-react"
import { servingLabel } from "../../format"
import type { MenuItem } from "../../queries"
import { PricePill } from "../price-pill"

/** `label` is read by screen readers before the text, only where the text doesn't say it already. */
type Detail = { key: string; icon: LucideIcon; label?: string; text: string }

/** Serving, prep time and calories as short chips; only the ones that are set. */
function itemDetails(item: MenuItem): Detail[] {
  const serving = servingLabel(item.servingSize)
  return [
    serving ? { key: "serving", icon: UtensilsIcon, text: serving } : null,
    item.prepMinutes ? { key: "prep", icon: TimerIcon, label: "Ready in", text: `~${item.prepMinutes} min` } : null,
    item.caloriesKcal !== null ? { key: "kcal", icon: FlameIcon, text: `${item.caloriesKcal.toLocaleString("en")} kcal` } : null,
  ].filter((d): d is Detail => d !== null)
}

const CHIP = "inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-full px-3 font-medium"

function Availability({ item, className }: { item: MenuItem; className?: string }) {
  return (
    <span
      className={cn(
        CHIP,
        "text-sm",
        item.isAvailable ? "bg-white/95 text-foreground ring-1 ring-black/5" : "bg-brand-black text-white",
        className,
      )}
    >
      <span aria-hidden className={cn("size-1.5 rounded-full", item.isAvailable ? "bg-success" : "bg-white")} />
      {item.isAvailable ? "Available" : "Sold out"}
    </span>
  )
}

/** Menu item details: large image, name, description, price, availability. No ordering. */
export function ItemSheet({ item, onOpenChange }: { item: MenuItem | null; onOpenChange: (open: boolean) => void }) {
  const details = item ? itemDetails(item) : []
  return (
    <Sheet open={item !== null} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="safe-pb mx-auto max-h-[92dvh] max-w-xl gap-0 overflow-y-auto rounded-t-3xl p-0"
      >
        {item ? (
          <>
            {item.imageUrl ? (
              <div className="relative h-56 w-full bg-muted sm:h-72">
                {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary-sized image */}
                <img
                  src={cldUrl(item.imageUrl, { width: 900, height: 600 })}
                  srcSet={`${cldUrl(item.imageUrl, { width: 600, height: 400 })} 600w, ${cldUrl(item.imageUrl, { width: 900, height: 600 })} 900w`}
                  sizes="(min-width: 640px) 576px, 100vw"
                  // Decorative: the name is the title right below, so it isn't read twice.
                  alt=""
                  className={cn("size-full object-cover", !item.isAvailable && "grayscale")}
                />
                <Availability item={item} className="absolute bottom-3 left-3 shadow-sm" />
              </div>
            ) : null}
            <SheetHeader className={"flex-row items-start justify-between gap-4 px-6 pt-6"}>
              <SheetTitle className="text-xl leading-snug font-bold break-words">{item.name}</SheetTitle>
              <SheetDescription asChild>
                <span className="shrink-0">
                  <PricePill item={item} size="lg" />
                </span>
              </SheetDescription>
            </SheetHeader>
            <div className="space-y-4 px-6 pb-2">
              {item.description ? (
                <p className="leading-relaxed whitespace-pre-line text-muted-foreground">{item.description}</p>
              ) : null}
              {/* Without a photo, availability leads the details row. */}
              {!item.imageUrl || details.length ? (
                <ul aria-label="Details" className="flex flex-wrap gap-2 text-sm">
                  {!item.imageUrl ? (
                    <li className="contents">
                      <Availability item={item} />
                    </li>
                  ) : null}
                  {details.map(({ key, icon: Icon, label, text }) => (
                    <li key={key} className={cn(CHIP, "bg-muted/70 tabular-nums")}>
                      <Icon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                      {label ? <span className="sr-only">{label} </span> : null}
                      <span className="min-w-0 break-words">{text}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
            <SheetFooter className="px-6 pt-5 pb-6">
              <SheetClose asChild>
                <Button size="lg" className="h-12 w-full rounded-full bg-brand-lime text-brand-black hover:bg-brand-lime-strong">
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
