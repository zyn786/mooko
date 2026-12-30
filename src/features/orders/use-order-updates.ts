"use client"

import { useEffect, useRef } from "react"
import type { GuestOrder } from "@/lib/engines/order"
import { POLL_MS } from "@/lib/engines/order/core"
import { myOrderAction } from "./actions"

/** Orders whose end the guest saw on the order page, so the menu doesn't send them back there. */
export const seenEnded = new Set<string>()

/** Asks for the order at once and then every few seconds while the page is on screen; `orderId` null stops it. */
export function useOrderUpdates(orderId: string | null, onOrder: (order: GuestOrder) => void) {
  const latest = useRef(onOrder)
  useEffect(() => {
    latest.current = onOrder
  })
  useEffect(() => {
    if (!orderId) return
    let stop = false
    const tick = async () => {
      if (document.visibilityState !== "visible") return
      // Offline or a hiccup: the next round tries again.
      const result = await myOrderAction({ orderId }).catch(() => null)
      if (!stop && result?.ok && result.data) latest.current(result.data)
    }
    void tick()
    const timer = window.setInterval(tick, POLL_MS)
    document.addEventListener("visibilitychange", tick)
    return () => {
      stop = true
      window.clearInterval(timer)
      document.removeEventListener("visibilitychange", tick)
    }
  }, [orderId])
}
