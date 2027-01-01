"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { newOrderCountAction } from "@/features/orders/actions"
import { ORDERS_CHANGED } from "@/features/orders/orders-changed"
import type { NavBadges } from "./nav-links"

const CHECK_MS = 15_000
const NewOrders = createContext<number | null>(null)

/** Keeps the Orders badge current on every dashboard page (V2 table orders); only while the page is on screen. */
export function LiveOrders({ restaurantId, initial, children }: { restaurantId: string; initial: number; children: ReactNode }) {
  const [count, setCount] = useState(initial)
  useEffect(() => {
    let stop = false
    const check = async () => {
      if (document.visibilityState !== "visible") return
      // Offline or a hiccup: the next round tries again.
      const result = await newOrderCountAction({ restaurantId }).catch(() => null)
      if (!stop && result?.ok && result.data !== undefined) setCount(result.data)
    }
    const timer = window.setInterval(check, CHECK_MS)
    document.addEventListener("visibilitychange", check)
    window.addEventListener(ORDERS_CHANGED, check)
    return () => {
      stop = true
      window.clearInterval(timer)
      document.removeEventListener("visibilitychange", check)
      window.removeEventListener(ORDERS_CHANGED, check)
    }
  }, [restaurantId])
  return <NewOrders value={count}>{children}</NewOrders>
}

/** The badges the page was loaded with, with the current number of new orders. */
export function useLiveBadges(badges: NavBadges): NavBadges {
  const orders = useContext(NewOrders)
  return orders === null ? badges : { ...badges, orders }
}
