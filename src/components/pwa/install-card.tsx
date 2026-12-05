"use client"

import { useSyncExternalStore } from "react"
import Link from "next/link"
import { DownloadIcon, SmartphoneIcon, XIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { installStore } from "./install-store"

/**
 * Optional "install the app" card for the dashboard. Hidden when already installed or
 * dismissed. Uses the native prompt where the browser offers one; otherwise links to
 * the instructions page (iPhone needs Share → Add to Home Screen).
 */
export function InstallCard() {
  const state = useSyncExternalStore(installStore.subscribe, installStore.getSnapshot, installStore.getServerSnapshot)
  if (state.standalone || state.dismissed) return null

  return (
    <div className="mb-6 flex items-start gap-3 rounded-2xl border bg-white p-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-black text-brand-lime">
        <SmartphoneIcon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-medium">Add Mooko to your home screen</p>
        <p className="text-sm text-muted-foreground">Open your dashboard like an app — no app store needed.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {state.canPrompt ? (
            <Button className="h-auto min-h-11 max-w-full whitespace-normal" onClick={() => void installStore.prompt()}>
              <DownloadIcon aria-hidden /> Install app
            </Button>
          ) : (
            <Button asChild className="h-auto min-h-11 max-w-full whitespace-normal">
              <Link href="/install">{state.isIOS ? "Show me how (iPhone)" : "How to install"}</Link>
            </Button>
          )}
        </div>
      </div>
      <Button variant="ghost" size="icon-lg" aria-label="Dismiss" onClick={() => installStore.dismiss()}>
        <XIcon />
      </Button>
    </div>
  )
}
