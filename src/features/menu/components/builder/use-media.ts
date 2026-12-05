"use client"

import { useSyncExternalStore } from "react"

/** Matches a CSS media query; `false` on the server and before hydration. */
export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query)
      list.addEventListener("change", onChange)
      return () => list.removeEventListener("change", onChange)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

/** Builder layouts (viewport widths; the dashboard sidebar takes 16rem from 1024 px). */
export const LAYOUT = {
  /** Categories · items · editor · preview. */
  fourPane: "(min-width: 1440px)",
  /** Categories · items · editor-or-preview. */
  threePane: "(min-width: 1280px)",
  /** Category tabs over items · editor-or-preview pane. */
  twoPane: "(min-width: 1024px)",
  /** Category tabs, editor as a right slide-over. Below this: phone layout. */
  tablet: "(min-width: 768px)",
} as const
