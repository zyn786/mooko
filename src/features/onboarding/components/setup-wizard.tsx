"use client"

import { useEffect, useRef } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import type { ExistingCategory } from "@/features/menu-import/draft-ops"
import type { WifiSettings } from "@/features/public-page/dashboard-queries"
import type { OpeningHours } from "@/features/public-page/hours-core"
import type { Usage } from "@/features/subscriptions/limits"
import { SETUP_STEPS, stepFrom, type SetupStep } from "../setup"
import { MenuStep } from "./menu-step"
import { PlaceStep } from "./place-step"
import { PrintStep } from "./print-step"
import { ScanStep } from "./scan-step"
import { WelcomeStep } from "./welcome-step"
import { WifiStep } from "./wifi-step"

/** The café being set up, as saved. */
export type SetupPlace = {
  id: string
  name: string
  slug: string
  city: string | null
  logoUrl: string | null
  pageUrl: string
  /** Guests can open the page (approved, published, trial or plan running). */
  live: boolean
}

export type SetupData = {
  place: SetupPlace
  currency: string
  /** Names on the live menu. */
  menu: ExistingCategory[]
  /** Photo scan is configured on this server. */
  canScan: boolean
  wifi: WifiSettings
  hours: OpeningHours
  testCode: { id: string; url: string; scans: number } | null
  tables: { number: number; url: string }[]
  codes: Usage
  done: Partial<Record<SetupStep, boolean>>
}

export type StepNav = {
  done: Partial<Record<SetupStep, boolean>>
  back?: () => void
  next: () => void
  go: (step: SetupStep) => void
}

/**
 * Owner setup, one thing per screen. The step is in the address (?step=), so reload and the phone's
 * back button work; each step saves to the real café as the owner goes on. From the dashboard
 * checklist (&from=home) a step is done on its own and returns there.
 */
export function SetupWizard({ data }: { data: SetupData | null }) {
  const router = useRouter()
  const params = useSearchParams()
  const step = stepFrom(params.get("step"), data !== null)
  const fromHome = params.get("from") === "home"
  /** Adding another café: the form starts empty instead of editing the current one. */
  const another = step === "place" && params.get("new") === "1"
  const shown = useRef(step)

  useEffect(() => {
    if (shown.current === step) return
    shown.current = step
    window.scrollTo(0, 0)
    document.querySelector<HTMLElement>("main h1")?.focus({ preventScroll: true })
  }, [step])

  const home = () => router.push("/dashboard")
  const go = (to: SetupStep) =>
    window.history.pushState(null, "", to === "welcome" ? "/onboarding" : `/onboarding?step=${to}${fromHome ? "&from=home" : ""}`)
  const at = SETUP_STEPS.findIndex((s) => s.key === step)
  const nav: StepNav = {
    done: another ? {} : (data?.done ?? {}),
    back: fromHome ? home : () => go(SETUP_STEPS[at - 1]!.key),
    next: () => (fromHome || at === SETUP_STEPS.length - 1 ? home() : go(SETUP_STEPS[at + 1]!.key)),
    go,
  }

  if (step === "welcome") {
    const resume = SETUP_STEPS.find((s) => s.key !== "welcome" && !data?.done[s.key])?.key
    return (
      <WelcomeStep
        place={data?.place ?? null}
        onStart={() => (data ? (resume ? go(resume) : home()) : go("place"))}
        onAnother={() => window.history.pushState(null, "", "/onboarding?step=place&new=1")}
      />
    )
  }
  if (step === "place" || !data) {
    // The key doesn't follow the café: saving creates it, and the form has to live on through that.
    return <PlaceStep key={another ? "new" : "place"} nav={nav} place={another ? null : (data?.place ?? null)} />
  }
  if (step === "menu") return <MenuStep nav={nav} data={data} />
  if (step === "wifi") return <WifiStep nav={nav} data={data} />
  if (step === "scan") return <ScanStep nav={nav} data={data} />
  return <PrintStep nav={nav} data={data} />
}
