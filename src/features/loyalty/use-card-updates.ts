"use client"

import { useEffect, useEffectEvent } from "react"
import { useRouter } from "next/navigation"
import { cardSnapshotAction } from "./actions"
import { celebrationOf, sameSnapshot, type CardSnapshot, type Celebration } from "./card-snapshot"

const POLL_MS = 4000
/** A forgotten open tab stops asking; coming back to it starts again. */
const MAX_POLLS = 150

/**
 * Keeps the guest's open card current: when staff add a stamp or hand over a reward, the page
 * refreshes, and a new stamp is passed on to be celebrated. Asks only while the page is on screen.
 */
export function useCardUpdates(slug: string, card: CardSnapshot, required: number, onStamp: (news: Celebration) => void) {
  const router = useRouter()
  const { stamps, completedCount, rewards, verified } = card
  const celebrate = useEffectEvent(onStamp)

  useEffect(() => {
    const shown: CardSnapshot = { stamps, completedCount, rewards, verified }
    // The last state the guest was told about, so a slow refresh never celebrates a stamp twice.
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
        const news = celebrationOf(told, now, required)
        told = now
        if (news) celebrate(news)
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
  }, [slug, stamps, completedCount, rewards, verified, required, router])
}
