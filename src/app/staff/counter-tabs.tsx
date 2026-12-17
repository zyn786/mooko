"use client"

import { useRef, type KeyboardEvent, type ReactNode } from "react"
import { CreditCardIcon, ReceiptTextIcon, UtensilsIcon, type LucideIcon } from "lucide-react"
import { cn } from "cn"
import { useStoredString } from "@/features/orders/components/browser-store"

export type CounterTab = { id: "orders" | "loyalty" | "menu"; label: string; panel: ReactNode }

const ICON: Record<CounterTab["id"], LucideIcon> = { orders: ReceiptTextIcon, loyalty: CreditCardIcon, menu: UtensilsIcon }

/**
 * The counter's sections as tabs (Orders · Loyalty · Menu) instead of one long page. Every panel
 * stays mounted while hidden, so the order board keeps polling and chiming on the other tabs. The
 * open tab is remembered for this browser tab.
 */
export function CounterTabs({ tabs }: { tabs: CounterTab[] }) {
  const [stored, store] = useStoredString("session", "mooko:counter:tab", tabs[0].id)
  const active = tabs.some((t) => t.id === stored) ? stored : tabs[0].id
  const refs = useRef<Record<string, HTMLButtonElement | null>>({})

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const i = tabs.findIndex((t) => t.id === active)
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = tabs[(i + step + tabs.length) % tabs.length]
    store(next.id)
    refs.current[next.id]?.focus()
  }

  return (
    <>
      <div className="sticky top-0 z-20 border-b bg-background/95 py-3">
        <div className="safe-px mx-auto max-w-6xl">
          <div role="tablist" aria-label="Counter" className="flex gap-1 rounded-2xl bg-muted p-1" onKeyDown={onKey}>
            {tabs.map((t) => {
              const Icon = ICON[t.id]
              const selected = t.id === active
              return (
                <button
                  key={t.id}
                  ref={(el) => {
                    refs.current[t.id] = el
                  }}
                  type="button"
                  role="tab"
                  id={`tab-${t.id}`}
                  aria-controls={`panel-${t.id}`}
                  aria-selected={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => store(t.id)}
                  className={cn(
                    "pressable inline-flex min-h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-[15px] font-semibold transition-colors",
                    selected
                      ? "bg-white text-foreground shadow-[0_1px_3px_rgb(0_0_0/0.12)]"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="size-[18px] shrink-0" aria-hidden />
                  <span className="truncate">{t.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
      {tabs.map((t) => (
        <div
          key={t.id}
          role="tabpanel"
          id={`panel-${t.id}`}
          aria-labelledby={`tab-${t.id}`}
          hidden={t.id !== active}
          className="safe-px mx-auto max-w-6xl py-6"
        >
          {t.panel}
        </div>
      ))}
    </>
  )
}
