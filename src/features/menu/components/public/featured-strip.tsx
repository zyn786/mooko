"use client"

import { useState } from "react"
import type { MenuItem } from "../../queries"
import { FeaturedCard } from "./menu-browser"
import { ItemSheet } from "./item-sheet"

/** Featured menu items on the restaurant page; tap opens the item details sheet. */
export function FeaturedStrip({ items }: { items: MenuItem[] }) {
  const [selected, setSelected] = useState<MenuItem | null>(null)
  return (
    <>
      <ul className="-mx-4 flex snap-x gap-3 no-scrollbar overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6">
        {items.map((item) => (
          <li key={item.id} className="w-40 shrink-0 snap-start">
            <FeaturedCard item={item} onSelect={setSelected} />
          </li>
        ))}
      </ul>
      <ItemSheet item={selected} onOpenChange={(open) => !open && setSelected(null)} />
    </>
  )
}
