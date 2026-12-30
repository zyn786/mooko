"use client"

import { useEffect, useRef, useState } from "react"
import { PlusIcon, XIcon } from "lucide-react"
import { formatMoney } from "@/lib/money"
import type { MenuItem } from "../../queries"

const WAIT_MS = 1500
const HIDE_MS = 7000
const PER_VISIT = 2

/**
 * After a dish is added, Mooko offers one thing that goes with it: at most twice a visit, never the
 * same dish again. `find` runs when it is time, so it sees the bag as it is by then.
 */
export function usePairingTip(find: (added: MenuItem, seen: ReadonlySet<string>) => MenuItem | undefined) {
  const [tip, setTip] = useState<MenuItem | null>(null)
  const seen = useRef(new Set<string>())
  const timer = useRef(0)
  const latest = useRef(find)
  useEffect(() => {
    latest.current = find
  })
  useEffect(() => () => clearTimeout(timer.current), [])

  function hide() {
    clearTimeout(timer.current)
    setTip(null)
  }
  function hideLater() {
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setTip(null), HIDE_MS)
  }
  function suggest(added: MenuItem) {
    hide()
    if (seen.current.size >= PER_VISIT) return
    timer.current = window.setTimeout(() => {
      const extra = latest.current(added, seen.current)
      if (!extra || document.querySelector("[role=dialog]")) return
      seen.current.add(extra.id)
      setTip(extra)
      hideLater()
    }, WAIT_MS)
  }
  return { tip, suggest, hide, hold: () => clearTimeout(timer.current), hideLater }
}

/** The bubble beside Mooko: the dish, + and "no thanks". Stays while it is pointed at or focused. */
export function PairingTip({
  item,
  onAdd,
  onClose,
  onHold,
  onLeave,
}: {
  item: MenuItem
  onAdd: (from: Element) => void
  onClose: () => void
  onHold: () => void
  onLeave: () => void
}) {
  return (
    <div
      onPointerEnter={onHold}
      onPointerLeave={onLeave}
      onFocus={onHold}
      onBlur={onLeave}
      className="pop pointer-events-auto absolute bottom-[calc(100%+0.625rem)] left-28 z-10 flex w-[min(17rem,calc(100vw-9.5rem))] items-center gap-1 rounded-2xl border bg-white py-1.5 pr-1 pl-3.5 shadow-lg before:absolute before:bottom-4 before:-left-1.5 before:size-3 before:rotate-45 before:border-b before:border-l before:border-border before:bg-white"
    >
      <p className="min-w-0 flex-1 text-[13px] leading-[1.1875rem] text-muted-foreground">
        Goes well with
        <span className="line-clamp-2 leading-[1.125rem] font-medium text-foreground">{item.name}</span>
        <span className="block text-xs text-foreground tabular-nums">{formatMoney(item.priceMinor, item.currency)}</span>
      </p>
      <button type="button" aria-label={`Add ${item.name}`} onClick={(e) => onAdd(e.currentTarget)} className="grid size-11 shrink-0 place-items-center rounded-full">
        <span className="pressable grid size-9 place-items-center rounded-full bg-brand-lime text-brand-black shadow-md">
          <PlusIcon className="size-4" aria-hidden />
        </span>
      </button>
      <button type="button" aria-label="No thanks" onClick={onClose} className="pressable grid h-11 w-8 shrink-0 place-items-center text-muted-foreground">
        <XIcon className="size-4" aria-hidden />
      </button>
    </div>
  )
}
