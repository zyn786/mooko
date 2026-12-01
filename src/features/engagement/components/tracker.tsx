"use client"

import { useEffect } from "react"

type TrackType =
  | "profile_view"
  | "menu_view"
  | "review_click"
  | "social_click"
  | "contact_click"
  | "directions_click"

function send(restaurantId: string, type: TrackType) {
  try {
    void fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ restaurantId, type }),
      keepalive: true, // survives navigation away (e.g. opening Google Reviews)
    }).catch(() => undefined)
  } catch {
    // Analytics must never break the page.
  }
}

/**
 * Records one anonymous view per page load and delegated clicks on elements marked
 * `data-track="<event>"`. No cookies, no identifiers in the browser.
 */
export function Tracker({ restaurantId, view }: { restaurantId: string; view?: "profile_view" | "menu_view" }) {
  useEffect(() => {
    // Inside the dashboard's live preview (framed by Mooko): the owner looking at their
    // own page must not count as guest traffic.
    if (window.self !== window.top) return
    if (view) send(restaurantId, view)
    function onClick(event: MouseEvent) {
      const target = (event.target as Element | null)?.closest<HTMLElement>("[data-track]")
      const type = target?.dataset.track as TrackType | undefined
      if (type) send(restaurantId, type)
    }
    document.addEventListener("click", onClick, { capture: true })
    return () => document.removeEventListener("click", onClick, { capture: true })
  }, [restaurantId, view])
  return null
}
