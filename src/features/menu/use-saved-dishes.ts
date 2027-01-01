"use client"

import { useEffect, useMemo, useState } from "react"
import { readStoredPrefix, useStoredPrefix } from "@/lib/browser-store"
import { parseFavourites } from "./guest-picks"
import { savedDishesAction, type SavedCafe } from "./saved-dishes"
import { FAVOURITES_KEY } from "./use-favourites"

/** As many as the action takes. */
const MAX_CAFES = 20
const MAX_DISHES = 200

const parse = (raw: string) =>
  (JSON.parse(raw) as [string, string][])
    .map(([slug, ids]) => ({ slug, ids: parseFavourites(ids).slice(0, MAX_DISHES) }))
    .filter((c) => c.ids.length)
    .slice(0, MAX_CAFES)

/**
 * Every dish this browser saved, at every café. The list is loaded once, so a dish whose heart is
 * turned off stays in place (and can be turned back on) until the page is opened again.
 */
export function useSavedDishes() {
  const raw = useStoredPrefix(FAVOURITES_KEY)
  const saved = useMemo(() => new Map(parse(raw).map((c) => [c.slug, new Set(c.ids)])), [raw])
  const [cafes, setCafes] = useState<SavedCafe[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let stopped = false
    const load = async () => {
      const wanted = parse(readStoredPrefix(FAVOURITES_KEY))
      const result = wanted.length ? await savedDishesAction({ cafes: wanted }).catch(() => null) : { ok: true as const, data: [] }
      if (stopped) return
      if (result?.ok) setCafes(result.data ?? [])
      else setFailed(true)
    }
    void load()
    return () => {
      stopped = true
    }
  }, [attempt])

  const isSaved = (slug: string, id: string) => saved.get(slug)?.has(id) ?? false
  const count = cafes
    ? cafes.reduce((n, c) => n + c.dishes.filter((d) => isSaved(c.slug, d.id)).length, 0)
    : [...saved.values()].reduce((n, ids) => n + ids.size, 0)
  return {
    cafes,
    failed,
    count,
    isSaved,
    retry: () => {
      setFailed(false)
      setAttempt((n) => n + 1)
    },
  }
}
