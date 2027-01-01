"use client"

import { useEffect, useRef } from "react"
import { ClockIcon, MessageSquareIcon, UtensilsIcon, WifiIcon } from "lucide-react"
import { GREET } from "@/components/mascot/engine"
import { Mascot, type MascotHandle } from "@/components/mascot/mascot"
import { DockButton, SetupShell, Sticker } from "./setup-parts"
import type { SetupPlace } from "./setup-wizard"

export function WelcomeStep({
  place,
  onStart,
  onAnother,
}: {
  /** The café this person already runs, if any. */
  place: SetupPlace | null
  onStart: () => void
  onAnother: () => void
}) {
  const mooko = useRef<MascotHandle>(null)
  useEffect(() => mooko.current?.feel(GREET), [])

  return (
    <SetupShell step="welcome" done={{}} dock={<DockButton onClick={onStart}>{place ? `Continue with ${place.name}` : "Set up my café"}</DockButton>}>
      <section aria-hidden className="setup-stage rounded-3xl bg-brand-black">
        <Mascot ref={mooko} line="none" rises />
        <Sticker icon={UtensilsIcon} look="lime" tilt={-5} order={0} className="top-6 left-4">
          Digital menu
        </Sticker>
        <Sticker icon={WifiIcon} look="white" tilt={6} order={1} className="top-9 right-5">
          Wi-Fi
        </Sticker>
        <Sticker icon={ClockIcon} look="line" tilt={4} order={2} className="top-19 left-8">
          Opening hours
        </Sticker>
        <Sticker icon={MessageSquareIcon} look="white" tilt={-6} order={3} className="top-24 right-4 max-[22.5rem]:top-31">
          Feedback
        </Sticker>
      </section>
      <div>
        <h1 tabIndex={-1} className="setup-h1">
          Your café, <mark className="setup-mark whitespace-nowrap">one tap away.</mark>
        </h1>
        <p className="mt-3 text-[1.0625rem] leading-6 text-muted-foreground">
          Name it, add a menu, scan it. You&apos;ll be live in minutes.
        </p>
      </div>
      {place ? (
        <button type="button" onClick={onAnother} className="h-11 self-start text-sm font-semibold underline underline-offset-4">
          Add another café
        </button>
      ) : (
        <p className="text-sm text-muted-foreground">Your 30-day free trial starts when you name your café.</p>
      )}
    </SetupShell>
  )
}
