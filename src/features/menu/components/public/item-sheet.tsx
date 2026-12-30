"use client"

import { useState, type ReactNode } from "react"
import { FlameIcon, TimerIcon, UtensilsIcon, XIcon, type LucideIcon } from "lucide-react"
import { cn } from "cn"
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { cldUrl } from "@/lib/cloudinary-url"
import { formatMoney } from "@/lib/money"
import { useSheetSwipe } from "@/lib/sheet-mobile"
import { servingLabel } from "../../format"
import type { MenuItem } from "../../queries"
import { FavouriteButton, ItemBadges, Price } from "./item-parts"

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

/** 16:9 crops for the sheet photo. */
const PHOTO_WIDTHS = [480, 800, 1200]

/**
 * Menu item details: photo, badges, name, description, price, favourite, and other dishes to look at.
 * Phones: grab handle and swipe down to close (useSheetSwipe); only the inner area scrolls, so the
 * handle and the close button stay put. `action` (V2 table orders) adds a pinned footer, e.g. the
 * option picker and "Add".
 */
export function ItemSheet({
  item,
  onOpenChange,
  showDiscountTag = true,
  action,
  favourite,
  onToggleFavourite,
  more,
  onSelect,
}: {
  item: MenuItem | null
  onOpenChange: (open: boolean) => void
  /** False when the menu shows its single "N% off every item" banner. */
  showDiscountTag?: boolean
  action?: (item: MenuItem, close: () => void) => ReactNode
  favourite: boolean
  onToggleFavourite: (id: string) => void
  /** "You might also like": other dishes in stock. */
  more: MenuItem[]
  onSelect: (item: MenuItem) => void
}) {
  // Radix mounts the content in a later commit, so keep the element in state, not in a ref.
  const [el, setEl] = useState<HTMLElement | null>(null)
  useSheetSwipe(el, { onOpenChange, overlaySelector: '[data-slot="sheet-overlay"]' })
  const details = item ? itemDetails(item) : []

  return (
    <Sheet open={item !== null} onOpenChange={onOpenChange}>
      <SheetContent
        ref={setEl}
        side="bottom"
        showCloseButton={false}
        swipeToDismiss={false}
        {...(item?.description ? {} : { "aria-describedby": undefined })}
        className="mx-auto flex max-h-[92dvh] max-w-xl flex-col gap-0 overflow-hidden rounded-t-3xl"
      >
        {item ? (
          <>
            {/* Above the scroller: the grab handle (phones) and the close button never scroll away. */}
            <div
              aria-hidden="true"
              data-sheet-drag-zone
              className="absolute inset-x-16 top-0 z-10 flex h-8 items-start justify-center pt-2 sm:hidden"
            >
              <span data-sheet-handle className="h-1.5 w-10 rounded-full bg-white/90 shadow-[0_0_0_1px_rgb(0_0_0/0.12)]" />
            </div>
            <SheetClose
              aria-label="Close"
              className="pressable absolute top-3 right-3 z-10 grid size-11 place-items-center rounded-full border bg-white"
            >
              <XIcon className="size-5" aria-hidden />
            </SheetClose>

            {/* Keyed: another dish opens at its top. */}
            <div key={item.id} data-slot="sheet-scroll" className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {item.imageUrl ? (
                <div className="h-[min(14rem,34dvh)] w-full bg-muted sm:h-[min(18rem,42dvh)]">
                  {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary-sized image */}
                  <img
                    src={cldUrl(item.imageUrl, { width: 800, height: 450 })}
                    srcSet={PHOTO_WIDTHS.map(
                      (w) => `${cldUrl(item.imageUrl!, { width: w, height: Math.round((w * 9) / 16) })} ${w}w`,
                    ).join(", ")}
                    sizes="(min-width: 640px) 576px, 100vw"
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
                  "space-y-3 px-5 pt-5 sm:px-6",
                  !item.imageUrl && "pt-9",
                  action ? "pb-4" : "pb-[calc(1.5rem+env(safe-area-inset-bottom))]",
                )}
              >
                <ItemBadges item={item} discount={showDiscountTag} long className={item.imageUrl ? undefined : "pr-12"} />
                <SheetTitle
                  className={cn(
                    "font-heading text-[1.375rem] leading-7 font-bold break-words text-pretty text-foreground",
                    !item.imageUrl && "pr-12",
                  )}
                >
                  {item.name}
                </SheetTitle>
                {item.description ? (
                  <SheetDescription className="text-base leading-relaxed whitespace-pre-line text-pretty text-muted-foreground">
                    {item.description}
                  </SheetDescription>
                ) : null}
                {details.length ? (
                  <ul aria-label="Details" className="flex flex-wrap gap-2 text-sm">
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
                <div className="flex items-center justify-between gap-3">
                  <Price item={item} large />
                  <FavouriteButton item={item} on={favourite} onToggle={onToggleFavourite} className="-mr-1" />
                </div>

                {more.length ? (
                  <section aria-labelledby="also-like" className="border-t pt-4">
                    <h3 id="also-like" className="mb-2.5 font-heading font-semibold">
                      You might also like
                    </h3>
                    <ul className="-mx-5 flex snap-x scroll-px-5 no-scrollbar gap-2.5 overflow-x-auto overscroll-x-contain px-5 pb-1 sm:-mx-6 sm:scroll-px-6 sm:px-6">
                      {more.map((m) => (
                        <li key={m.id} className="w-52 shrink-0 snap-start">
                          <button
                            type="button"
                            onClick={() => onSelect(m)}
                            className="pressable flex h-full w-full items-center gap-2.5 rounded-2xl border bg-white p-2 text-left hover:border-brand-black"
                          >
                            <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-muted">
                              {m.imageUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element -- Cloudinary-sized image
                                <img
                                  src={cldUrl(m.imageUrl, { width: 96, height: 96 })}
                                  alt=""
                                  width={48}
                                  height={48}
                                  decoding="async"
                                  className="size-full object-cover"
                                />
                              ) : (
                                <UtensilsIcon className="size-4 text-muted-foreground/60" aria-hidden />
                              )}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-semibold">{m.name}</span>
                              <span className="block text-xs text-muted-foreground tabular-nums">
                                {formatMoney(m.priceMinor, m.currency)}
                              </span>
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}
              </div>
            </div>
            {action ? (
              // Keyed: the quantity, option and note belong to one dish.
              <div
                key={`action-${item.id}`}
                className="shrink-0 border-t bg-white px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-6"
              >
                {action(item, () => onOpenChange(false))}
              </div>
            ) : null}
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  )
}
