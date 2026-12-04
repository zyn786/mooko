"use client"

import { useSyncExternalStore } from "react"
import { CheckCircle2Icon, DownloadIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { installStore } from "@/components/pwa/install-store"

// Stable server snapshot: render nothing until the browser's real state is known.
const NEUTRAL = { canPrompt: false, isIOS: false, standalone: false, dismissed: false }
const getNeutral = () => NEUTRAL

export function InstallButton() {
  const state = useSyncExternalStore(installStore.subscribe, installStore.getSnapshot, getNeutral)
  if (state.standalone) {
    return (
      <p className="flex items-center gap-2 rounded-2xl bg-brand-lime p-4 font-medium">
        <CheckCircle2Icon className="size-5" aria-hidden /> Mooko is installed on this device.
      </p>
    )
  }
  if (!state.canPrompt) return null
  return (
    <Button size="lg" className="min-h-12" onClick={() => void installStore.prompt()}>
      <DownloadIcon aria-hidden /> Install Mooko on this device
    </Button>
  )
}
