"use client"

import { useState, type ReactNode } from "react"
import { FlameIcon, QrCodeIcon, TimerIcon, UtensilsIcon, XIcon, type LucideIcon } from "lucide-react"
import { cn } from "cn"
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { cldUrl } from "@/lib/cloudinary-url"
import { useSheetSwipe } from "@/lib/sheet-mobile"
import { servingLabel } from "../../format"
import type { MenuOrdering } from "../../ordering"
import type { MenuItem } from "../../queries"
import { FavouriteButton, ItemBadges, Price } from "./item-parts"
import { MiniCard, type QuickAdd } from "./mini-card"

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

/** 2:1 crops for the sheet photo. */
const PHOTO_WIDTHS = [480, 800, 1200]

/**
 * One dish: photo, badges, name, description, price and what goes with it. Bottom sheet on phones
 * (grab handle, swipe down: useSheetSwipe), centred from 768px. With `ordering` it also holds size,
 * note and a pinned Add button.
 */
export function ItemSheet({
  item,
  onOpenChange,
  showDiscountTag = true,
  ordering,
  onAdd,
  scanHint,
  favourite,
  onToggleFavourite,
  more,
  onSelect,
}: {
  item: MenuItem | null
  onOpenChange: (open: boolean) => void
  /** False when the menu shows its single "N% off every item" banner. */
  showDiscountTag?: boolean
  ordering?: MenuOrdering
  onAdd: QuickAdd
  /** This café takes orders from its tables: say how. */
  scanHint: boolean
  favourite: boolean
  onToggleFavourite: (id: string) => void
  /** Other dishes in stock, and why they are shown. */
  more: { title: string; items: MenuItem[] }
  onSelect: (item: MenuItem) => void
}) {
  // Radix mounts the content in a later commit, so keep the element in state, not in a ref.
  const [el, setEl] = useState<HTMLElement | null>(null)
  useSheetSwipe(el, { onOpenChange, overlaySelector: '[data-slot="sheet-overlay"]' })
  const details = item ? itemDetails(item) : []
  const canOrder = !!ordering && !!item?.isAvailable

  const suggestions = more.items.length ? (
    <section aria-labelledby="goes-with" className="mt-1 border-t pt-4 pb-1">
      <h3 id="goes-with" className="mb-2.5 font-heading font-semibold">
        {more.title}
      </h3>
      <ul className="-mx-5 flex snap-x scroll-px-5 no-scrollbar gap-2.5 overflow-x-auto overscroll-x-contain px-5 pb-1">
        {more.items.map((m) => (
          <MiniCard key={m.id} item={m} ordering={ordering} onAdd={onAdd} onSelect={onSelect} />
        ))}
      </ul>
    </section>
  ) : null

  return (
    <Sheet open={item !== null} onOpenChange={onOpenChange}>
      <SheetContent
        ref={setEl}
        side="bottom"
        showCloseButton={false}
        swipeToDismiss={false}
        {...(item?.description ? {} : { "aria-describedby": undefined })}
        className="mx-auto flex max-h-[90dvh] max-w-md flex-col gap-0 overflow-hidden rounded-t-3xl bg-white md:top-1/2 md:bottom-auto md:-translate-y-1/2 md:rounded-3xl"
      >
        {item ? (
          <>
            {/* Above the scroller: the grab handle (phones), heart and close button never scroll away. */}
            <div
              aria-hidden="true"
              data-sheet-drag-zone
              className="absolute inset-x-28 top-0 z-10 flex h-8 items-start justify-center pt-2 sm:hidden"
            >
              <span data-sheet-handle className="h-1.5 w-10 rounded-full bg-white/90 shadow-[0_0_0_1px_rgb(0_0_0/0.12)]" />
            </div>
            <div className="absolute top-3 right-3 z-20 flex gap-2">
              <FavouriteButton item={item} on={favourite} onToggle={onToggleFavourite} large />
              <SheetClose
                aria-label="Close"
                className="pressable grid size-11 place-items-center rounded-full bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <XIcon className="size-5" aria-hidden />
              </SheetClose>
            </div>

            {/* Keyed: another dish opens at its top. */}
            <div key={item.id} data-slot="sheet-scroll" className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {item.imageUrl ? (
                <div className="h-[min(14rem,34dvh)] w-full bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary-sized image */}
                  <img
                    src={cldUrl(item.imageUrl, { width: 800, height: 400 })}
                    srcSet={PHOTO_WIDTHS.map((w) => `${cldUrl(item.imageUrl!, { width: w, height: w / 2 })} ${w}w`).join(", ")}
                    sizes="(min-width: 448px) 448px, 100vw"
                    // Decorative: the name is the title right below, so it isn't read twice.
                    alt=""
                    decoding="async"
                    fetchPriority="high"
                    draggable={false}
                    className={cn("size-full object-cover select-none", !item.isAvailable && "grayscale")}
                  />
                </div>
              ) : null}
              <div
                className={cn(
                  "flex flex-col gap-3 px-5",
                  item.imageUrl ? "pt-4" : "pt-5",
                  !canOrder && "pb-[max(1.25rem,env(safe-area-inset-bottom))]",
                )}
              >
                {/* Without a photo the buttons sit beside the first lines. */}
                <div className={cn("flex flex-col gap-2", !item.imageUrl && "min-h-11 pr-26")}>
                  <ItemBadges item={item} discount={showDiscountTag} long />
                  <SheetTitle className="font-heading text-[1.375rem] leading-7 font-bold tracking-tight break-words text-pretty text-foreground">
                    {item.name}
                  </SheetTitle>
                </div>
                {item.description ? (
                  <SheetDescription className="text-[15px] leading-[1.375rem] whitespace-pre-line text-pretty text-muted-foreground">
                    {item.description}
                  </SheetDescription>
                ) : null}
                {details.length ? (
                  <ul aria-label="Details" className="flex flex-wrap gap-2 text-[13px]">
                    {details.map(({ key, icon: Icon, label, text }) => (
                      <li
                        key={key}
                        className="inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-full bg-muted px-3 font-medium tabular-nums"
                      >
                        <Icon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                        {label ? <span className="sr-only">{label} </span> : null}
                        <span className="min-w-0 break-words">{text}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
                {/* With several sizes, each size shows its own price. */}
                {canOrder && item.variants.length > 1 ? null : <Price item={item} large />}

                {canOrder ? (
                  ordering.form(item, suggestions)
                ) : (
                  <>
                    {!item.isAvailable ? (
                      <Notice>Sold out right now.{more.items.length ? " Try one of these instead." : ""}</Notice>
                    ) : scanHint ? (
                      <Notice icon>Scan the code on your table to order.</Notice>
                    ) : null}
                    {suggestions}
                  </>
                )}
              </div>
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  )
}

function Notice({ icon = false, children }: { icon?: boolean; children: ReactNode }) {
  return (
    <p className="flex items-center gap-3 rounded-xl bg-muted px-4 py-3 text-[15px]">
      {icon ? <QrCodeIcon className="size-5 shrink-0" aria-hidden /> : null}
      <span>{children}</span>
    </p>
  )
}
