"use client"

import { useState } from "react"
import { ChevronRightIcon, UtensilsIcon } from "lucide-react"
import { cn } from "cn"
import { cldUrl } from "@/lib/cloudinary-url"
import { formatMoney } from "@/lib/money"
import type { MenuItem } from "../../queries"
import { ItemSheet } from "./item-sheet"

/** Featured items on the restaurant page as a compact grouped list; tap opens details. */
export function FeaturedStrip({ items }: { items: MenuItem[] }) {
  const [selected, setSelected] = useState<MenuItem | null>(null)
  return (
    <>
      <ul className="divide-y divide-black/5 overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-black/[0.05]">
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => setSelected(item)}
              className="flex w-full items-center gap-3 p-3 text-left transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring active:bg-muted/60"
              aria-label={`${item.name}, ${formatMoney(item.priceMinor, item.currency)}${item.isAvailable ? "" : ", sold out"}`}
            >
              {item.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- Cloudinary thumbnail
                <img
                  src={cldUrl(item.imageUrl, { width: 112, height: 112 })}
                  alt=""
                  width={56}
                  height={56}
                  loading="lazy"
                  className={cn("size-14 shrink-0 rounded-xl bg-muted object-cover", !item.isAvailable && "grayscale")}
                />
              ) : (
                <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-muted">
                  <UtensilsIcon className="size-5 text-muted-foreground" aria-hidden />
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className={cn("block truncate font-semibold", !item.isAvailable && "text-muted-foreground line-through")}>
                  {item.name}
                </span>
                {item.description ? (
                  <span className="mt-0.5 line-clamp-1 block text-sm text-muted-foreground">{item.description}</span>
                ) : !item.isAvailable ? (
                  <span className="mt-0.5 block text-sm text-muted-foreground">Sold out</span>
                ) : null}
              </span>
              <span className="shrink-0 text-sm font-bold tabular-nums">{formatMoney(item.priceMinor, item.currency)}</span>
              <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground/60" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <ItemSheet item={selected} onOpenChange={(open) => !open && setSelected(null)} />
    </>
  )
}
