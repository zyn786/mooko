"use client"

import { useMemo } from "react"
import { updateStoredString, useStoredString } from "@/lib/browser-store"
import { parseFavourites } from "./guest-picks"

/** Followed by the restaurant's slug. */
export const FAVOURITES_KEY = "mooko:favourites:"

function toggled(raw: string | null, id: string) {
  const next = new Set(parseFavourites(raw ?? "[]"))
  if (!next.delete(id)) next.add(id)
  return JSON.stringify([...next])
}

/** The same switch for a list of dishes from many restaurants (the guest's profile). */
export function toggleFavourite(restaurantSlug: string, id: string) {
  updateStoredString(FAVOURITES_KEY + restaurantSlug, (raw) => toggled(raw, id))
}

/**
 * The guest's saved dishes at one restaurant, shared by its page and its menu. They stay in this
 * browser: no account, nothing sent to Mooko.
 */
export function useFavourites(restaurantSlug: string): [ReadonlySet<string>, (id: string) => void] {
  const [raw, store] = useStoredString("local", FAVOURITES_KEY + restaurantSlug, "[]")
  const favourites = useMemo(() => new Set(parseFavourites(raw)), [raw])
  return [favourites, (id) => store(toggled(raw, id))]
}
