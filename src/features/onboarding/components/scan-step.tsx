"use client"

import { useCallback, useEffect, useRef, useState, useTransition } from "react"
import Link from "next/link"
import { CheckIcon, UtensilsIcon } from "lucide-react"
import { GREET } from "@/components/mascot/engine"
import { Mascot, type MascotHandle } from "@/components/mascot/mascot"
import { Skeleton } from "@/components/ui/skeleton"
import { ensureTestCode } from "../setup-actions"
import { DockButton, FieldError, QrImage, SetupShell, StepHead, Sticker } from "./setup-parts"
import type { SetupData, StepNav } from "./setup-wizard"

const CHECK_EVERY_MS = 2500
/** A tab left open stops asking after ten minutes. */
const MAX_CHECKS = 240
const OUTLINE_BUTTON =
  "pressable grid h-12 place-items-center rounded-full border bg-white font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"

/** A real scan of a real table code: when it is counted, the owner has seen that everything works. */
export function ScanStep({ nav, data }: { nav: StepNav; data: SetupData }) {
  const { place, testCode } = data
  const [live, setLive] = useState(Boolean(testCode?.scans))
  const [error, setError] = useState<string | null>(null)
  const [, startMaking] = useTransition()
  const mooko = useRef<MascotHandle>(null)
  /** Scans before this test, so an older one doesn't count as it. */
  const [before, setBefore] = useState<number | null>(testCode?.scans ?? null)
  const needsCode = place.live && !testCode

  const make = useCallback(
    () =>
      startMaking(async () => {
        const result = await ensureTestCode({ restaurantId: place.id })
        setError(result.ok ? null : result.error)
        if (result.ok) setBefore(0)
      }),
    [place.id],
  )
  const asked = useRef(false)
  useEffect(() => {
    if (!needsCode || asked.current) return
    asked.current = true
    make()
  }, [needsCode, make])

  const codeId = testCode?.id
  useEffect(() => {
    if (live || !place.live || !codeId) return
    let checks = 0
    let busy = false
    const timer = setInterval(async () => {
      if (busy || document.hidden) return
      if (++checks > MAX_CHECKS) return clearInterval(timer)
      busy = true
      try {
        const res = await fetch(`/api/qr/${codeId}/scans`, { cache: "no-store" })
        if (res.ok && ((await res.json()) as { scans: number }).scans > (before ?? 0)) setLive(true)
      } catch {
        // Offline for a moment: the next check tries again.
      } finally {
        busy = false
      }
    }, CHECK_EVERY_MS)
    return () => clearInterval(timer)
  }, [live, place.live, codeId, before])

  useEffect(() => {
    if (live) {
      window.scrollTo(0, 0)
      document.querySelector<HTMLElement>("main h1")?.focus({ preventScroll: true })
      mooko.current?.feel(GREET)
      mooko.current?.cheer(5)
    } else mooko.current?.feel(GREET)
  }, [live])

  const dishes = data.menu.reduce((n, c) => n + c.items.length, 0)

  if (!place.live) {
    return (
      <SetupShell step="scan" done={nav.done} onBack={nav.back} dock={<DockButton onClick={nav.next}>Continue</DockButton>}>
        <StepHead title="Not live yet.">Guests can&apos;t open your page right now, so there is nothing to scan.</StepHead>
        <Link href="/dashboard" className={OUTLINE_BUTTON}>
          See why on your dashboard
        </Link>
      </SetupShell>
    )
  }

  if (live) {
    return (
      <SetupShell
        key="live"
        step="scan"
        done={{ ...nav.done, scan: true }}
        onBack={nav.back}
        dock={<DockButton onClick={() => nav.go("print")}>Print table cards</DockButton>}
      >
        <section aria-hidden className="setup-stage rounded-3xl bg-brand-black">
          <Mascot ref={mooko} line="none" />
          <Sticker icon={CheckIcon} look="lime" tilt={-6} order={0} className="top-7 left-5">
            Page is live
          </Sticker>
          <Sticker icon={UtensilsIcon} look="white" tilt={5} order={1} className="top-12 right-5">
            {dishes ? `${dishes} ${dishes === 1 ? "dish" : "dishes"}` : "Menu next"}
          </Sticker>
        </section>
        <div role="status">
          <h1 tabIndex={-1} className="setup-h1">
            You&apos;re <mark className="setup-mark">live!</mark>
          </h1>
          <p className="mt-2 text-[1.0625rem] leading-6 text-muted-foreground">
            {place.name} is ready for guests. Now put it on your tables.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <a href={`/b/${place.slug}`} target="_blank" rel="noopener" className={OUTLINE_BUTTON}>
            See my page
          </a>
          <button
            type="button"
            className={OUTLINE_BUTTON}
            onClick={() => {
              // Count from now: this asks for a new scan.
              setBefore((n) => Math.max(n ?? 0, testCode?.scans ?? 0))
              setLive(false)
            }}
          >
            Show my QR
          </button>
        </div>
      </SetupShell>
    )
  }

  return (
    <SetupShell
      step="scan"
      done={nav.done}
      onBack={nav.back}
      dock={
        <DockButton tone="white" onClick={nav.next}>
          Skip the test
        </DockButton>
      }
    >
      <StepHead title="Now scan it.">Open your camera and point it here.</StepHead>
      <section aria-label="Your QR code" className="setup-seat flex flex-col items-center rounded-3xl bg-brand-lime p-5 text-center">
        <div className="w-full max-w-62 rounded-3xl bg-white p-2">
          {testCode ? (
            <QrImage url={testCode.url} label={`QR code of ${place.name}`} className="block w-full" />
          ) : (
            <Skeleton className="aspect-square w-full rounded-2xl" />
          )}
        </div>
        <p className="mt-3 w-full text-[0.9375rem] font-semibold break-all">{place.pageUrl.replace(/^https?:\/\/(www\.)?/, "")}</p>
        {testCode ? (
          <a
            href={testCode.url}
            target="_blank"
            rel="noopener"
            className="pressable mt-3 grid h-13 w-full place-items-center rounded-full bg-brand-black font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
          >
            Open it on this phone
          </a>
        ) : null}
        <Mascot ref={mooko} line="none" />
      </section>
      {error ? (
        <div>
          <FieldError id="setup-code-error">{error}</FieldError>
          <button type="button" onClick={make} className="mt-1 h-11 font-semibold underline underline-offset-4">
            Try again
          </button>
        </div>
      ) : (
        <p role="status" className="text-center text-sm text-muted-foreground">
          {testCode ? "Waiting for your scan. This page notices it by itself." : "Making your QR code…"}
        </p>
      )}
    </SetupShell>
  )
}
