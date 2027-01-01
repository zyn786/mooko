"use client"

import Link from "next/link"
import { useState } from "react"
import { HeartIcon, RefreshCwIcon, UtensilsIcon } from "lucide-react"
import { cn } from "cn"
import { Skeleton } from "@/components/ui/skeleton"
import { cldUrl } from "@/lib/cloudinary-url"
import { guestToast } from "@/features/public-page/guest-toast"
import { toggleFavourite } from "../../use-favourites"
import type { useSavedDishes } from "../../use-saved-dishes"
import { Price } from "./item-parts"

const CHIP = "pressable inline-flex min-h-11 max-w-full items-center rounded-full border px-4 text-[0.8125rem] font-medium"

/** The dishes this browser saved, café by café (the guest's profile). */
export function SavedDishes({ cafes, failed, isSaved, retry }: ReturnType<typeof useSavedDishes>) {
  const [only, setOnly] = useState<string | null>(null)

  if (failed) {
    return (
      <div role="alert" className="grid justify-items-center gap-3 rounded-2xl border bg-white p-6 text-center">
        <p className="text-sm">Couldn&apos;t load your saved dishes. Check your connection.</p>
        <button type="button" onClick={retry} className="pressable inline-flex h-11 items-center gap-2 rounded-full bg-muted px-5 text-sm font-semibold">
          <RefreshCwIcon className="size-4" aria-hidden />
          Try again
        </button>
      </div>
    )
  }
  if (!cafes) {
    return (
      <div className="grid gap-2.5" aria-busy="true" aria-label="Loading your saved dishes">
        <Skeleton className="h-22 rounded-2xl" />
        <Skeleton className="h-22 rounded-2xl" />
      </div>
    )
  }
  if (!cafes.length) {
    return (
      <div className="grid justify-items-center gap-2 rounded-2xl border bg-white px-6 py-8 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-muted">
          <HeartIcon className="size-5" aria-hidden />
        </span>
        <h2 className="font-heading text-lg font-semibold tracking-tight">No saved dishes yet</h2>
        <p className="max-w-xs text-sm text-muted-foreground">Tap the heart on a dish in any café&apos;s menu and it shows up here.</p>
      </div>
    )
  }

  return (
    <section aria-labelledby="saved-dishes" className="grid gap-4">
      <h2 id="saved-dishes" className="font-heading text-lg font-semibold tracking-tight">
        Favourite dishes
      </h2>
      {cafes.length > 1 ? (
        <div role="group" aria-label="Filter by café" className="flex flex-wrap gap-2">
          {[{ slug: null, name: "All" }, ...cafes].map((c) => (
            <button
              key={c.slug ?? "all"}
              type="button"
              aria-pressed={only === c.slug}
              onClick={() => setOnly(c.slug)}
              className={cn(CHIP, only === c.slug ? "border-brand-black bg-brand-black text-white" : "bg-white hover:bg-muted")}
            >
              <span className="truncate">{c.name}</span>
            </button>
          ))}
        </div>
      ) : null}
      <ul className="grid gap-2.5">
        {cafes
          .filter((c) => only === null || c.slug === only)
          .flatMap((c) =>
            c.dishes.map((d) => {
              const on = isSaved(c.slug, d.id)
              return (
                <li key={d.id} className="flex items-center gap-2 rounded-2xl border bg-white p-3">
                  <Link href={`/b/${c.slug}/menu?dish=${d.id}`} prefetch={false} className="pressable flex min-w-0 flex-1 items-center gap-3.5 rounded-xl">
                    {d.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- Cloudinary serves the right size
                      <img src={cldUrl(d.imageUrl, { width: 128, height: 128 })} alt="" width={64} height={64} loading="lazy" className="size-16 shrink-0 rounded-xl bg-muted object-cover" />
                    ) : (
                      <span aria-hidden className="grid size-16 shrink-0 place-items-center rounded-xl bg-muted">
                        <UtensilsIcon className="size-5 text-muted-foreground" />
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block font-heading font-semibold tracking-tight break-words">{d.name}</span>
                      <span className="block text-[0.8125rem] break-words text-muted-foreground">
                        {c.name}
                        {d.isAvailable ? "" : " · Sold out"}
                      </span>
                      <Price item={d} />
                    </span>
                  </Link>
                  <button
                    type="button"
                    aria-pressed={on}
                    aria-label={`Favourite: ${d.name}`}
                    onClick={() => {
                      toggleFavourite(c.slug, d.id)
                      guestToast(on ? "Removed from favourites" : "Saved to your favourites")
                    }}
                    className="pressable grid size-11 shrink-0 place-items-center rounded-full border hover:bg-muted"
                  >
                    <HeartIcon className={cn("size-5", on && "fill-current")} aria-hidden />
                  </button>
                </li>
              )
            }),
          )}
      </ul>
      <p className="text-[0.8125rem] text-muted-foreground">Saved in this browser only.</p>
    </section>
  )
}
