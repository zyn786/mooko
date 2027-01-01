"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import Link from "next/link"
import { ChevronDownIcon, CircleHelpIcon, CopyIcon, SmartphoneIcon } from "lucide-react"
import { cn } from "cn"
import { Mascot, type MascotHandle } from "@/components/mascot/mascot"
import { WAITING, type Mood } from "@/components/mascot/engine"
import { useStoredString } from "@/lib/browser-store"
import { copyText } from "@/lib/copy-text"
import { wifiQrText } from "../wifi-qr"
import { GuestSheet } from "./guest-sheet"

type WifiInfo = { ssid: string; security: string; password: string | null }

/** copied: the guest is off to their phone's settings; check: back again, "Did it connect?" */
type Step = "start" | "copied" | "blocked" | "check" | "done"

const MOOD: Record<Step, Mood> = { start: 0, copied: 4, blocked: 2, check: 0, done: 5 }

const BUTTON =
  "pressable inline-flex h-12 w-full items-center justify-center gap-2 rounded-full px-6 text-[0.9375rem] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-lime [&_svg]:size-5"
const LIME = cn(BUTTON, "bg-brand-lime text-brand-black hover:bg-brand-lime-strong")
const OUTLINE = cn(BUTTON, "border border-white/30 hover:bg-white/10")

type Props = {
  restaurantId: string
  /** Offered once the guest is connected; null when there is none. */
  menuHref: string | null
  cardHref: string | null
  /** "Tell the café it's not working"; null when feedback is off. */
  onReport: (() => void) | null
}

export function WifiSheet({ open, onOpenChange, ...props }: Props & { open: boolean; onOpenChange: (open: boolean) => void }) {
  // The password is fetched only when the sheet opens, then kept while the page is open.
  const [info, setInfo] = useState<WifiInfo | null>(null)
  return (
    <GuestSheet open={open} onOpenChange={onOpenChange} title="Guest Wi-Fi" className="bg-brand-black text-white">
      <WifiBody {...props} info={info} onInfo={setInfo} />
    </GuestSheet>
  )
}

function WifiBody({
  restaurantId,
  menuHref,
  cardHref,
  onReport,
  info,
  onInfo,
}: Props & { info: WifiInfo | null; onInfo: (info: WifiInfo) => void }) {
  // Phones may reload this page while the guest is in their settings, so this tab remembers the copy.
  const [wasCopied, storeCopied] = useStoredString("session", `mooko:wifi-copied:${restaurantId}`, "")
  const [step, setStep] = useState<Step>(wasCopied ? "check" : "start")
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [helpOpen, setHelpOpen] = useState(false)
  const mascot = useRef<MascotHandle>(null)
  const body = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (info) return
    const stop = new AbortController()
    fetch("/api/wifi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ restaurantId }),
      cache: "no-store",
      signal: stop.signal,
    })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as WifiInfo & { error?: string }
        if (stop.signal.aborted) return
        if (res.ok) onInfo(data)
        else setError(res.status === 429 ? "Too many tries. Wait a while and try again." : "The Wi-Fi details aren't available right now.")
      })
      .catch(() => !stop.signal.aborted && setError("No connection. Turn on mobile data and try again."))
    return () => stop.abort()
  }, [info, restaurantId, onInfo, attempt])

  useEffect(() => mascot.current?.feel(WAITING), [])

  function show(next: Step, mood: Mood = MOOD[next]) {
    setStep(next)
    mascot.current?.feel(mood || WAITING)
    if (mood) mascot.current?.react(mood)
  }

  // Back from the phone's Wi-Fi settings: ask if it worked.
  useEffect(() => {
    if (step !== "copied") return
    const onVisible = () => {
      if (document.visibilityState !== "visible") return
      setStep("check")
      mascot.current?.feel(WAITING)
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => document.removeEventListener("visibilitychange", onVisible)
  }, [step])

  async function copy() {
    if (!info?.password) return
    const ok = await copyText(info.password, body.current ?? undefined)
    storeCopied(ok ? "1" : null)
    show(ok ? "copied" : "blocked")
  }

  function answer(connected: boolean) {
    storeCopied(null)
    setHelpOpen(!connected)
    if (connected) show("done")
    else show("start", 2)
  }

  const secured = !info || Boolean(info.password)
  const text: Record<Step, { title: string; line: ReactNode }> = {
    start: {
      title: "Free Wi-Fi",
      line: secured ? "No login page. Just copy the password." : "No password needed. Choose the network in your phone's settings.",
    },
    copied: {
      title: "Password copied",
      line: (
        <>
          Open your phone&apos;s Wi-Fi settings, choose <strong className="font-semibold break-all text-white">{info?.ssid}</strong> and paste it.
        </>
      ),
    },
    blocked: { title: "Copy it by hand", line: "This browser blocks copying. Press and hold the password below." },
    check: { title: "Did it connect?", line: "Welcome back." },
    done: { title: "You're connected", line: "Enjoy your visit." },
  }

  return (
    <div ref={body} className="flex flex-col p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      <Mascot ref={mascot} waves className="mx-auto" />
      <div role="status" className="mt-3 text-center">
        <p key={step} className="rise font-heading text-[1.75rem] leading-[2.125rem] font-bold tracking-tight">
          {text[step].title}
        </p>
        <p key={`${step}-line`} className="rise mt-1 text-[0.9375rem] leading-[1.375rem] text-balance text-[#D4D4CE]">
          {text[step].line}
        </p>
      </div>

      {error && !info ? (
        <div className="mt-5 flex flex-col gap-4">
          <p role="alert" className="rounded-xl bg-white/10 px-4 py-3 text-center text-[0.9375rem]">
            {error}
          </p>
          <button
            type="button"
            className={OUTLINE}
            onClick={() => {
              setError(null)
              setAttempt((n) => n + 1)
            }}
          >
            Try again
          </button>
        </div>
      ) : null}

      {step !== "done" && !(error && !info) ? (
        <dl aria-busy={!info} className="mt-5 divide-y divide-white/15 rounded-xl bg-white/10 px-4">
          <LoginRow label="Network" value={info?.ssid} className="text-base leading-[1.375rem]" />
          {secured ? <LoginRow label="Password" value={info?.password} className="text-[1.375rem] leading-7" /> : null}
        </dl>
      ) : null}

      {info ? (
        <>
          <div className="mt-4 flex flex-col gap-2 empty:hidden">
            {!info.password ? null : step === "check" ? (
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className={OUTLINE} onClick={() => answer(false)}>
                  Not yet
                </button>
                <button type="button" className={LIME} onClick={() => answer(true)}>
                  Yes
                </button>
              </div>
            ) : step === "done" ? (
              <>
                {menuHref ? (
                  <Link href={menuHref} className={LIME}>
                    See the menu
                  </Link>
                ) : null}
                {cardHref ? (
                  <Link href={cardHref} prefetch={false} className={OUTLINE}>
                    Open my stamp card
                  </Link>
                ) : null}
              </>
            ) : (
              <button type="button" className={step === "start" ? LIME : OUTLINE} onClick={() => void copy()}>
                <CopyIcon aria-hidden />
                {{ start: "Copy password", copied: "Copy again", blocked: "Try again" }[step]}
              </button>
            )}
          </div>

          <div className="mt-4 flex flex-col gap-2">
            <Fold icon={<SmartphoneIcon />} title="Connect another phone">
              <WifiQr info={info} />
            </Fold>
            {/* Keyed: "Not yet" opens it, and the guest can still close it. */}
            <Fold key={String(helpOpen)} icon={<CircleHelpIcon />} title="Not connecting?" defaultOpen={helpOpen}>
              <ol className="list-decimal space-y-2 pl-5 text-[0.9375rem] leading-[1.375rem] text-[#D4D4CE]">
                <li>
                  Choose <strong className="font-semibold break-all text-white">{info.ssid}</strong>, not another network with a
                  similar name.
                </li>
                {info.password ? <li>Paste the password instead of typing it. Capital letters and symbols matter.</li> : null}
                <li>If it still fails, tap &quot;Forget this network&quot; and join again.</li>
              </ol>
              {onReport ? (
                <button type="button" onClick={onReport} className={cn(OUTLINE, "mt-4 h-11 text-[0.8125rem]")}>
                  Tell the café it&apos;s not working
                </button>
              ) : null}
            </Fold>
          </div>
        </>
      ) : null}
    </div>
  )
}

function LoginRow({ label, value, className }: { label: string; value: string | null | undefined; className: string }) {
  return (
    <div className="py-3">
      <dt className="text-[0.75rem] leading-4 font-medium text-[#D4D4CE]">{label}</dt>
      <dd className={cn("mt-0.5 font-mono font-semibold break-all select-all", className)}>
        {value ?? (
          <span className="block h-[1lh] py-1">
            <span className="block h-full w-40 rounded-md bg-white/10" />
            <span className="sr-only">Loading</span>
          </span>
        )}
      </dd>
    </div>
  )
}

function Fold({
  icon,
  title,
  defaultOpen = false,
  children,
}: {
  icon: ReactNode
  title: string
  defaultOpen?: boolean
  children: ReactNode
}) {
  const ref = useRef<HTMLDetailsElement>(null)
  const [open, setOpen] = useState(defaultOpen)
  // Opened for the guest ("Not yet"): bring it into view.
  useEffect(() => {
    if (defaultOpen) ref.current?.scrollIntoView({ block: "nearest" })
  }, [defaultOpen])
  return (
    <details ref={ref} open={open} onToggle={(e) => setOpen(e.currentTarget.open)} className="group rounded-xl bg-white/10">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-xl px-4 text-[0.9375rem] font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-lime [&::-webkit-details-marker]:hidden [&_svg]:size-5 [&_svg]:shrink-0">
        {icon}
        <span className="flex-1">{title}</span>
        <ChevronDownIcon className="text-[#D4D4CE] transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      {open ? <div className="px-4 pb-4">{children}</div> : null}
    </details>
  )
}

/** The other phone's camera joins the network from this code. Drawn on this phone, only when asked for. */
function WifiQr({ info }: { info: WifiInfo }) {
  const [src, setSrc] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let stopped = false
    import("qrcode")
      .then(({ default: QRCode }) =>
        QRCode.toString(wifiQrText(info), { type: "svg", margin: 4, color: { dark: "#111111", light: "#ffffff" } }),
      )
      .then((svg) => !stopped && setSrc(`data:image/svg+xml,${encodeURIComponent(svg)}`))
      .catch(() => !stopped && setFailed(true))
    return () => {
      stopped = true
    }
  }, [info])

  if (failed) {
    return (
      <p role="alert" className="text-center text-[0.9375rem]">
        The code couldn&apos;t be made. Share the password instead.
      </p>
    )
  }
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <div className="size-56 overflow-hidden rounded-xl bg-white">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element -- made on this phone (data: URL)
          <img src={src} alt={`QR code to join ${info.ssid}`} width={224} height={224} className="size-full" />
        ) : null}
      </div>
      <p className="text-[0.9375rem] text-[#D4D4CE]">Point the other phone&apos;s camera here to join.</p>
    </div>
  )
}
