"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { cardSnapshotAction } from "../actions"
import { sameSnapshot, snapshotNews, type CardSnapshot } from "../card-snapshot"

const POLL_MS = 4000
/** A forgotten open tab stops asking; coming back to it starts again. */
const MAX_POLLS = 150

/**
 * Keeps the guest's open card current: when staff add a stamp or hand over a reward, the page
 * refreshes and says so. Asks only while the page is on screen.
 */
export function CardLiveUpdates({ slug, stamps, completedCount, rewards, verified }: { slug: string } & CardSnapshot) {
  const router = useRouter()

  useEffect(() => {
    const shown: CardSnapshot = { stamps, completedCount, rewards, verified }
    // The last state the guest was told about, so a slow refresh never announces a stamp twice.
    let told = shown
    let stopped = false
    let polls = 0
    let timer: ReturnType<typeof setTimeout> | undefined

    const poll = async () => {
      polls++
      const result = await cardSnapshotAction({ slug }).catch(() => null)
      if (stopped) return
      const now = result?.ok ? result.data : null
      if (now && !sameSnapshot(now, shown)) {
        const news = snapshotNews(told, now)
        told = now
        if (news) toast.success(news)
        router.refresh()
      }
      schedule()
    }
    const schedule = () => {
      clearTimeout(timer)
      if (stopped || document.visibilityState !== "visible" || polls >= MAX_POLLS) return
      timer = setTimeout(poll, POLL_MS)
    }
    const onVisible = () => {
      polls = 0
      schedule()
    }

    schedule()
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      stopped = true
      clearTimeout(timer)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [slug, stamps, completedCount, rewards, verified, router])

  return null
}
