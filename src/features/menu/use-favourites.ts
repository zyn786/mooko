"use client"

import { useMemo } from "react"
import { useStoredString } from "@/lib/browser-store"
import { parseFavourites } from "./guest-picks"

/**
 * The guest's saved dishes at one restaurant, shared by its page and its menu. They stay in this
 * browser: no account, nothing sent to Mooko.
 */
export function useFavourites(restaurantSlug: string): [ReadonlySet<string>, (id: string) => void] {
  const [raw, store] = useStoredString("local", `mooko:favourites:${restaurantSlug}`, "[]")
  const favourites = useMemo(() => new Set(parseFavourites(raw)), [raw])
  function toggle(id: string) {
    const next = new Set(favourites)
    if (!next.delete(id)) next.add(id)
    store(JSON.stringify([...next]))
  }
  return [favourites, toggle]
}
