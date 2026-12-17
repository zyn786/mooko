"use client"

import type { ReactNode } from "react"
import { Tabs, tabPanelProps, useTabParam, type TabItem } from "@/components/ui/tabs"

const ID = "loyalty"

/**
 * Loyalty page tabs (UX audit Step 13): Card, Treats, Messages, Results. The tab lives in ?tab=.
 * Every panel stays mounted (unsaved form input survives switching); only the selected one shows.
 */
export function LoyaltyTabs({ items, panels }: { items: TabItem[]; panels: Record<string, ReactNode> }) {
  const values = items.map((t) => t.value)
  const [value, setValue] = useTabParam("tab", values, values[0] ?? "card")

  return (
    <div className="space-y-6">
      <Tabs label="Loyalty" items={items} value={value} onChange={setValue} idBase={ID} />
      <div {...tabPanelProps(ID, value)}>
        {items.map((t) => (
          <div key={t.value} hidden={t.value !== value}>
            {panels[t.value]}
          </div>
        ))}
      </div>
    </div>
  )
}
