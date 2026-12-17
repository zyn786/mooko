"use client"

import { useOptimistic, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Tabs, type TabItem } from "@/components/ui/tabs"

/**
 * New · Reviewed · Archived · All as the shared Tabs. The list is server-rendered from the URL, so
 * a tab navigates to its href; the tab switches at once while the list loads. The page marks the
 * list as the tab panel: id `${idBase}-panel`, labelled by `${idBase}-tab-${value}`.
 */
export function StatusTabs({
  items,
  value,
  hrefs,
  idBase,
}: {
  items: TabItem[]
  value: string
  hrefs: Record<string, string>
  idBase: string
}) {
  const router = useRouter()
  const [shown, setShown] = useOptimistic(value)
  const [, startTransition] = useTransition()
  return (
    <Tabs
      label="Feedback status"
      items={items}
      value={shown}
      idBase={idBase}
      onChange={(next) =>
        startTransition(() => {
          setShown(next)
          router.push(hrefs[next] ?? "/dashboard/feedback", { scroll: false })
        })
      }
    />
  )
}
