"use client"

import { useState, useSyncExternalStore, type ComponentType } from "react"
import {
  CircleCheckIcon,
  DownloadIcon,
  EllipsisVerticalIcon,
  MonitorDownIcon,
  MonitorIcon,
  ShareIcon,
  SmartphoneIcon,
  SquarePlusIcon,
} from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { installStore, type InstallPlatform, type InstallState } from "@/components/pwa/install-store"

type Step = { lead: string; detail?: string; icon?: ComponentType<{ className?: string }> }

const GUIDES: Record<InstallPlatform, { tab: string; title: string; steps: Step[] }> = {
  ios: {
    tab: "iPhone",
    title: "iPhone and iPad · Safari",
    steps: [
      { lead: "Open mooko.app in Safari." },
      {
        lead: "Tap the Share button.",
        detail: "The square with an arrow, at the bottom of the screen (top right on iPad).",
        icon: ShareIcon,
      },
      { lead: "Scroll down and tap “Add to Home Screen”.", icon: SquarePlusIcon },
      { lead: "Tap “Add”.", detail: "Mooko appears on your home screen." },
    ],
  },
  android: {
    tab: "Android",
    title: "Android · Chrome or Samsung Internet",
    steps: [
      { lead: "Open mooko.app in Chrome or Samsung Internet." },
      {
        lead: "Open the browser menu.",
        detail: "⋮ at the top right in Chrome, ≡ at the bottom in Samsung Internet.",
        icon: EllipsisVerticalIcon,
      },
      { lead: "Tap “Install app” or “Add to Home screen”.", icon: DownloadIcon },
      { lead: "Confirm.", detail: "Mooko appears with your other apps." },
    ],
  },
  desktop: {
    tab: "Computer",
    title: "Computer · Chrome or Edge",
    steps: [
      { lead: "Open mooko.app in Chrome or Edge." },
      { lead: "Click the install icon.", detail: "At the right end of the address bar.", icon: MonitorDownIcon },
      { lead: "Click “Install”.", detail: "Mooko opens in its own window." },
    ],
  },
}

const ORDER: InstallPlatform[] = ["ios", "android", "desktop"]
const TAB_ICON: Record<InstallPlatform, ComponentType<{ className?: string }>> = {
  ios: SmartphoneIcon,
  android: SmartphoneIcon,
  desktop: MonitorIcon,
}

// Same surfaces as the marketing site (blocks.tsx CARD / LIME_CTA), kept here so this client
// component doesn't pull the server-side marketing shell into the browser bundle.
const CARD =
  "rounded-[28px] bg-white ring-1 ring-black/[0.06] shadow-[0_12px_32px_-16px_rgb(17_17_17/0.12)] max-sm:rounded-[22px]"
const LIME_CTA = "h-12 rounded-full bg-brand-lime px-7 text-base text-brand-black hover:bg-brand-lime-strong"

// Stable server snapshot. Until the browser's real state is known, nothing device-specific is claimed.
const NEUTRAL: InstallState = { platform: "android", canPrompt: false, isIOS: false, standalone: false, dismissed: false }
const getNeutral = () => NEUTRAL

/** Install help that fits the visitor's device, with the native prompt where the browser offers one. */
export function InstallGuide() {
  const state = useSyncExternalStore(installStore.subscribe, installStore.getSnapshot, getNeutral)
  const [picked, setPicked] = useState<InstallPlatform | null>(null)
  const [justInstalled, setJustInstalled] = useState(false)
  const known = state !== NEUTRAL
  const tab = picked ?? state.platform
  const guide = GUIDES[tab]

  async function install() {
    if (await installStore.prompt()) setJustInstalled(true)
  }

  return (
    <div className="space-y-5">
      {state.standalone || justInstalled ? (
        <div className="flex items-start gap-3 rounded-[22px] bg-brand-lime p-6" role="status">
          <CircleCheckIcon className="mt-0.5 size-6 shrink-0" aria-hidden />
          <div>
            <p className="font-semibold">Mooko is installed on this device.</p>
            <p className="mt-1 text-sm text-brand-black/75">Open it from your home screen any time.</p>
          </div>
        </div>
      ) : state.canPrompt ? (
        <div className="rounded-[28px] bg-brand-black p-6 text-white max-sm:rounded-[22px] sm:p-8">
          <p className="font-heading text-2xl font-extrabold tracking-[-0.03em]">Install in one tap</p>
          <p className="mt-1.5 text-white/70">Your browser can add Mooko for you.</p>
          <Button size="lg" className={cn("mt-6 w-full sm:w-auto", LIME_CTA)} onClick={() => void install()}>
            <DownloadIcon aria-hidden /> Install Mooko
          </Button>
        </div>
      ) : null}

      <div className="flex gap-1 rounded-full bg-white p-1 ring-1 ring-black/[0.06]" role="group" aria-label="Choose your device">
        {ORDER.map((p) => {
          const Icon = TAB_ICON[p]
          return (
            <button
              key={p}
              type="button"
              aria-pressed={tab === p}
              className={cn(
                "inline-flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-[15px] font-semibold whitespace-nowrap transition-colors",
                tab === p ? "bg-brand-black text-white" : "text-muted-foreground hover:text-foreground",
              )}
              onClick={() => setPicked(p)}
            >
              <Icon className="hidden size-4 sm:block" aria-hidden />
              {GUIDES[p].tab}
            </button>
          )
        })}
      </div>

      <section aria-labelledby="install-steps" className={cn("p-6 sm:p-8", CARD)}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="install-steps" className="font-heading text-2xl font-extrabold tracking-[-0.03em]">
            {guide.title}
          </h2>
          {known && tab === state.platform ? (
            <span className="rounded-full bg-brand-lime px-3 py-1 text-xs font-bold text-brand-black">This device</span>
          ) : null}
        </div>
        <ol className="mt-6 space-y-3">
          {guide.steps.map((step, i) => {
            const Icon = step.icon
            return (
              <li key={step.lead} className="flex items-start gap-3 rounded-2xl bg-[#f7f7f5] p-3.5">
                <span
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-black text-sm font-semibold text-brand-lime"
                  aria-hidden
                >
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1 pt-1">
                  <p className="font-medium">{step.lead}</p>
                  {step.detail ? <p className="mt-0.5 text-sm text-muted-foreground">{step.detail}</p> : null}
                </div>
                {Icon ? (
                  <span
                    className="grid size-9 shrink-0 place-items-center rounded-xl bg-white ring-1 ring-black/[0.08]"
                    aria-hidden
                  >
                    <Icon className="size-5" />
                  </span>
                ) : null}
              </li>
            )
          })}
        </ol>
      </section>
    </div>
  )
}
