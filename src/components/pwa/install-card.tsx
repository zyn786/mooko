"use client"

import { useState, useSyncExternalStore } from "react"
import Link from "next/link"
import { DownloadIcon, SmartphoneIcon, XIcon } from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { installStore } from "./install-store"

/**
 * Optional "install the app" card for the dashboard. Hidden when already installed or
 * dismissed. Uses the native prompt where the browser offers one; otherwise links to
 * the instructions page (iPhone needs Share → Add to Home Screen).
 */
export function InstallCard() {
  const state = useSyncExternalStore(installStore.subscribe, installStore.getSnapshot, installStore.getServerSnapshot)
  // Dismiss collapses the card smoothly (grid rows 1fr → 0fr) instead of yanking the page up.
  const [closing, setClosing] = useState(false)
  if (state.standalone || state.dismissed) return null

  function dismiss() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) installStore.dismiss()
    else setClosing(true)
  }

  return (
    <div
      className={cn(
        "grid transition-[grid-template-rows,opacity] duration-300 ease-(--ease-ios)",
        closing ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr]",
      )}
      onTransitionEnd={(e) => {
        if (closing && e.target === e.currentTarget && e.propertyName === "grid-template-rows") installStore.dismiss()
      }}
    >
      <div className="min-h-0 overflow-hidden">
        <div className="mb-6 flex items-start gap-3 rounded-2xl border bg-white p-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-black text-brand-lime">
            <SmartphoneIcon className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-medium">Add Mooko to your home screen</p>
            <p className="text-sm text-muted-foreground">Open your dashboard like an app — no app store needed.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {state.canPrompt ? (
                <Button className="min-h-11" onClick={() => void installStore.prompt()}>
                  <DownloadIcon aria-hidden /> Install app
                </Button>
              ) : (
                <Button asChild className="min-h-11">
                  <Link href="/install">{state.isIOS ? "Show me how (iPhone)" : "How to install"}</Link>
                </Button>
              )}
            </div>
          </div>
          <Button variant="ghost" size="icon-lg" aria-label="Dismiss" onClick={dismiss}>
            <XIcon />
          </Button>
        </div>
      </div>
    </div>
  )
}
