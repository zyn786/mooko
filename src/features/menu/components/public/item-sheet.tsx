"use client"

import { useState, type ReactNode } from "react"
import { cn } from "cn"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { cldUrl } from "@/lib/cloudinary-url"
import { formatMoney } from "@/lib/money"
import { useSheetSwipe } from "@/lib/sheet-mobile"
import { FlameIcon, TimerIcon, UtensilsIcon, type LucideIcon } from "lucide-react"
import { itemPriceLabel, servingLabel } from "../../format"
import type { MenuItem } from "../../queries"
import { TagPills } from "../tag-pills"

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
        // Same pill text as the menu's category chips.
        "text-[13px] font-semibold",
        item.isAvailable ? "bg-white/95 text-foreground border" : "bg-brand-black text-white",
        className,
      )}
    >
      <span aria-hidden className={cn("size-1.5 rounded-full", item.isAvailable ? "bg-success" : "bg-white")} />
      {item.isAvailable ? "Available" : "Sold out"}
    </span>
  )
}

/** "PKR 1,165" → ["PKR", "1,165"]. */
function splitMoney(label: string): [string, string] {
  const m = /^([A-Z]{3})[\s ]*(.*)$/.exec(label)
  return m ? [m[1], m[2]] : ["", label]
}

/**
 * Same price language as the menu rows and Featured cards (plain bold price, small muted currency,
 * struck regular price), larger. The "−N%" tag only when the menu shows no single offer banner.
 */
function Price({ item, showDiscountTag }: { item: MenuItem; showDiscountTag: boolean }) {
  const [currency, amount] = splitMoney(itemPriceLabel(item))
  const regular = item.regularPriceMinor && item.regularPriceMinor > item.priceMinor ? item.regularPriceMinor : null
  // Integer math: 1 - 1156/1445 is 0.1999… in floating point.
  const percent = regular ? Math.round(((regular - item.priceMinor) * 100) / regular) : 0
  return (
    <span className="inline-flex shrink-0 flex-wrap items-baseline gap-x-2.5 gap-y-1">
      <span
        className={cn(
          "font-heading text-2xl font-bold whitespace-nowrap tabular-nums",
          !item.isAvailable && "text-muted-foreground line-through",
        )}
      >
        <span className="text-sm font-semibold tracking-wide text-muted-foreground">{currency}</span> {amount}
      </span>
      {regular ? (
        <>
          <span className="sr-only">, regular price </span>
          <s className="text-base font-medium whitespace-nowrap text-muted-foreground tabular-nums">
            {splitMoney(formatMoney(regular, item.currency))[1]}
          </s>
          {showDiscountTag && item.isAvailable && percent >= 1 ? (
            <span className="rounded-full bg-brand-lime px-2 text-xs leading-5 font-semibold whitespace-nowrap text-brand-black tabular-nums">
              <span aria-hidden>−{percent}%</span>
              <span className="sr-only">, {percent}% off</span>
            </span>
          ) : null}
        </>
      ) : null}
    </span>
  )
}

/** 16:9 crops for the sheet photo. */
const PHOTO_WIDTHS = [480, 800, 1200]

/**
 * Menu item details: photo, name, price, description, availability. Phones: grab handle and
 * swipe down to close (useSheetSwipe); only the inner area scrolls, so the handle stays put.
 * `action` (V2 table orders) adds a pinned footer, e.g. the option picker and "Add".
 */
export function ItemSheet({
  item,
  onOpenChange,
  showDiscountTag = true,
  action,
}: {
  item: MenuItem | null
  onOpenChange: (open: boolean) => void
  /** False when the menu shows its single "N% off every item" banner. */
  showDiscountTag?: boolean
  action?: (item: MenuItem, close: () => void) => ReactNode
}) {
  // Radix mounts the content in a later commit, so keep the element in state, not in a ref.
  const [el, setEl] = useState<HTMLElement | null>(null)
  useSheetSwipe(el, { onOpenChange, overlaySelector: '[data-slot="sheet-overlay"]' })
  const details = item ? itemDetails(item) : []
  const hasDetails = item ? item.tags.length > 0 || !item.imageUrl || details.length > 0 : false

  return (
    <Sheet open={item !== null} onOpenChange={onOpenChange}>
      <SheetContent
        ref={setEl}
        side="bottom"
        showCloseButton={false}
        swipeToDismiss={false}
        {...(item?.description ? {} : { "aria-describedby": undefined })}
        className="mx-auto flex max-h-[92dvh] max-w-xl flex-col overflow-hidden rounded-t-3xl"
      >
        {item ? (
          <>
            {/* Above the scroller: the grab handle (phones) never scrolls away. Closes with a swipe down, a tap on
                the dimmed page or Esc (no close button, owner 2026-12-09). */}
            <div
              aria-hidden="true"
              data-sheet-drag-zone
              className="absolute inset-x-16 top-0 z-10 flex h-8 items-start justify-center pt-2 sm:hidden"
            >
              <span data-sheet-handle className="h-1.5 w-10 rounded-full bg-white/90 shadow-[0_0_0_1px_rgb(0_0_0/0.12)]" />
            </div>

            <div data-slot="sheet-scroll" className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {item.imageUrl ? (
                <div className="relative h-[min(14rem,34dvh)] w-full shrink-0 bg-muted sm:h-[min(18rem,42dvh)]">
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
                  <Availability item={item} className="absolute bottom-3 left-3 shadow-sm" />
                </div>
              ) : null}
              <div data-slot="sheet-header" className="px-5 pt-5 sm:px-6">
                <SheetTitle className="font-heading text-xl leading-snug font-bold break-words text-balance text-foreground">
                  {item.name}
                </SheetTitle>
                <div className="mt-2.5">
                  <Price item={item} showDiscountTag={showDiscountTag} />
                </div>
              </div>
              <div
                className={cn(
                  "space-y-4 px-5 pt-3 sm:px-6",
                  action ? "pb-4" : "pb-[calc(2rem+env(safe-area-inset-bottom))]",
                )}
              >
                {item.description ? (
                  <SheetDescription className="text-base leading-relaxed whitespace-pre-line text-pretty text-muted-foreground">
                    {item.description}
                  </SheetDescription>
                ) : null}
                {hasDetails ? (
                  <div className="space-y-4">
                    <TagPills tags={item.tags} long />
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
                ) : null}
              </div>
            </div>
            {action ? (
              <div className="shrink-0 border-t bg-white px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-6">
                {action(item, () => onOpenChange(false))}
              </div>
            ) : null}
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  )
}
