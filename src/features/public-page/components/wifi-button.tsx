"use client"

import { useEffect, useState, type ReactNode } from "react"
import Link from "next/link"
import {
  CheckIcon,
  ChevronDownIcon,
  CircleHelpIcon,
  CopyIcon,
  EyeIcon,
  EyeOffIcon,
  KeyRoundIcon,
  Loader2Icon,
  LockIcon,
  RouterIcon,
  SmartphoneIcon,
  WifiIcon,
} from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { StableText } from "@/components/ui/stable-text"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { useStoredString } from "@/lib/browser-store"
import { wifiQrText } from "../wifi-qr"
import { ActionTile } from "./action-tile"

type WifiInfo = { ssid: string; security: string; password: string | null }

const SECURITY_LABEL: Record<string, string> = {
  WPA: "WPA / WPA2 / WPA3",
  WEP: "WEP",
  nopass: "Open network",
}

/** copied: waiting for the guest to come back from their phone's settings; check: "Did it connect?" */
type Step = "start" | "copied" | "check" | "done"

export function WifiButton({
  restaurantId,
  networkName,
  menuHref,
  tileClassName,
}: {
  restaurantId: string
  /** Shown under "Wi-Fi" on the tile; the password is fetched only when the sheet opens. */
  networkName?: string | null
  /** Offered once the guest is connected; null when there is no menu. */
  menuHref?: string | null
  tileClassName?: string
}) {
  const [info, setInfo] = useState<WifiInfo | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<Step>("start")
  const [showHelp, setShowHelp] = useState(false)
  // Phones may reload this page while the guest is in their settings, so this tab remembers the copy.
  const [wasCopied, storeCopied] = useStoredString("session", `mooko:wifi-copied:${restaurantId}`, "")

  // Back from the phone's Wi-Fi settings: ask if it worked.
  useEffect(() => {
    if (!open || step !== "copied") return
    const onVisible = () => {
      if (document.visibilityState === "visible") setStep("check")
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => document.removeEventListener("visibilitychange", onVisible)
  }, [open, step])

  function answer(connected: boolean) {
    storeCopied(null)
    setStep(connected ? "done" : "start")
    setShowHelp(!connected)
  }

  async function load() {
    if (info || loading) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch("/api/wifi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ restaurantId }),
        cache: "no-store",
      })
      const body = (await res.json()) as WifiInfo & { error?: string }
      if (!res.ok) throw new Error(body.error ?? "Wi-Fi details are unavailable right now.")
      setInfo(body)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Wi-Fi details are unavailable right now.")
    } finally {
      setLoading(false)
    }
  }

  async function copyPassword() {
    if (!info?.password) return
    try {
      await navigator.clipboard.writeText(info.password)
      setCopied(true)
      setError(null)
      setStep("copied")
      storeCopied("1")
      setTimeout(() => setCopied(false), 2500)
    } catch {
      setRevealed(true)
      setError("Couldn't copy automatically — select the password and copy it.")
    }
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) {
          setStep(wasCopied ? "check" : "start")
          setShowHelp(false)
          void load()
        } else setRevealed(false)
      }}
    >
      <SheetTrigger asChild>
        <ActionTile icon={<WifiIcon aria-hidden />} label="Wi-Fi" hint={networkName ?? "Free"} className={tileClassName} />
      </SheetTrigger>
      <SheetContent side="bottom" className="safe-pb mx-auto max-h-[92dvh] max-w-lg gap-0 overflow-hidden rounded-t-3xl border-0">
        <div aria-hidden className="mx-auto mt-3 h-1.5 w-12 rounded-full bg-black/10" />
        <SheetHeader className="flex-row items-center gap-3 pt-4 pr-14 pb-3 pl-6 text-left">
          <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-black text-brand-lime">
            <WifiIcon className="size-6" />
          </span>
          <div className="min-w-0">
            <SheetTitle className="text-lg font-bold">Guest Wi-Fi</SheetTitle>
            <SheetDescription>Free for guests. Copy the password, then join in your Wi-Fi settings.</SheetDescription>
          </div>
        </SheetHeader>
        {/* Only this part scrolls: the title and the close button stay in reach. */}
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-6 pb-6">
          {loading ? (
            <p className="flex items-center gap-2 py-4 text-muted-foreground">
              <Loader2Icon className="size-4 animate-spin" aria-hidden /> Loading…
            </p>
          ) : null}
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          {info ? (
            <>
              {info.password && step === "check" ? <ConnectCheck onAnswer={answer} /> : null}
              {step === "done" ? (
                <div role="status" className="rise space-y-3 rounded-2xl bg-brand-black p-4 text-white">
                  <p className="flex items-center gap-2 font-heading text-lg font-bold">
                    <CheckIcon className="size-5 text-brand-lime" aria-hidden /> You&apos;re connected
                  </p>
                  {menuHref ? (
                    <Button asChild size="lg" className="h-12 w-full rounded-xl bg-brand-lime text-base text-brand-black hover:bg-brand-lime-strong">
                      <Link href={menuHref}>See the menu</Link>
                    </Button>
                  ) : null}
                </div>
              ) : null}
              {/* One grouped card: network name, then password. */}
              <div className="rise divide-y overflow-hidden rounded-2xl border bg-muted/50">
                <div className="flex items-center gap-3 px-4 py-3">
                  <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl border bg-white text-muted-foreground">
                    <RouterIcon className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-muted-foreground">Network name</p>
                    <p className="font-mono text-[1.0625rem] font-semibold break-all sm:text-[0.9375rem]">{info.ssid}</p>
                  </div>
                </div>
                {info.password ? (
                  <div className="flex items-center gap-3 px-4 py-3">
                    <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl border bg-white text-muted-foreground">
                      <KeyRoundIcon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-muted-foreground">Password</p>
                      <p
                        className={cn(
                          "font-mono text-[1.0625rem] font-semibold tracking-wider break-all sm:text-[0.9375rem]",
                          revealed && "select-all",
                        )}
                      >
                        {revealed ? (
                          info.password // One line, extra dots clipped: the mask is decorative, not the real length (was wrapping at 320px).
                        ) : (
                          <span aria-label="Hidden password" className="block overflow-hidden whitespace-nowrap">
                            ••••••••••
                          </span>
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRevealed((v) => !v)}
                      aria-pressed={revealed}
                      className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full border bg-white px-3 text-xs font-semibold text-muted-foreground hover:text-foreground"
                    >
                      {revealed ? <EyeOffIcon className="size-3.5" aria-hidden /> : <EyeIcon className="size-3.5" aria-hidden />}
                      <StableText value={revealed ? "Hide" : "Show"} options={["Show", "Hide"]} />
                      <span className="sr-only"> password</span>
                    </button>
                  </div>
                ) : null}
              </div>
              <p className="inline-flex items-center gap-1 px-1 text-xs font-medium text-muted-foreground">
                <LockIcon className="size-3.5" aria-hidden />
                {SECURITY_LABEL[info.security] ?? info.security}
                {info.password ? "" : " — no password needed"}
              </p>

              {info.password ? (
                <Button
                  type="button"
                  size="lg"
                  className={cn(
                    "h-13 w-full rounded-xl text-base",
                    copied
                      ? "bg-brand-black text-brand-lime hover:bg-brand-black"
                      : "bg-brand-lime text-brand-black ring-1 ring-black/10 ring-inset hover:bg-brand-lime-strong",
                  )}
                  onClick={() => void copyPassword()}
                >
                  {copied ? <CheckIcon key="ok" className="pop" aria-hidden /> : <CopyIcon key="copy" aria-hidden />}
                  {copied ? "Password copied" : "Copy password"}
                </Button>
              ) : null}
              <p className="sr-only" aria-live="polite">
                {copied ? "Password copied" : ""}
              </p>
              {step === "copied" ? (
                <p className="rounded-xl bg-success/10 px-4 py-2.5 text-center text-sm font-medium text-success">
                  Now open Wi-Fi settings, pick <span className="font-semibold">{info.ssid}</span> and paste.
                </p>
              ) : null}

              <div className="divide-y rounded-2xl border">
                <Fold icon={<SmartphoneIcon />} title="Connect another phone">
                  <WifiQr info={info} />
                </Fold>
                {/* Keyed: "Not yet" opens it, and the guest can still close it. */}
                <Fold key={String(showHelp)} icon={<CircleHelpIcon />} title="Not connecting?" defaultOpen={showHelp}>
                  <ol className="list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
                    <li>
                      Choose <span className="font-semibold break-all text-foreground">{info.ssid}</span>, not another network with a
                      similar name.
                    </li>
                    {info.password ? <li>Paste the password instead of typing it. Capital letters and symbols matter.</li> : null}
                    <li>Still not working? Choose &quot;Forget this network&quot; on your phone, join again, or ask our team.</li>
                  </ol>
                </Fold>
              </div>
            </>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  )
}

/** Shown when the guest comes back after copying the password. */
function ConnectCheck({ onAnswer }: { onAnswer: (connected: boolean) => void }) {
  return (
    <div role="group" aria-labelledby="wifi-check" className="rise space-y-3 rounded-2xl bg-brand-black p-4 text-white">
      <p id="wifi-check" role="status" className="font-heading text-lg font-bold">
        Did it connect?
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onAnswer(false)}
          className="pressable h-12 rounded-xl border border-white/30 font-semibold hover:bg-white/10"
        >
          Not yet
        </button>
        <button
          type="button"
          onClick={() => onAnswer(true)}
          className="pressable h-12 rounded-xl bg-brand-lime font-semibold text-brand-black hover:bg-brand-lime-strong"
        >
          Yes
        </button>
      </div>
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
  const [open, setOpen] = useState(defaultOpen)
  return (
    <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)} className="group">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 rounded-2xl px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="text-muted-foreground [&_svg]:size-4">
          {icon}
        </span>
        <span className="flex-1">{title}</span>
        <ChevronDownIcon className="size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      {open ? <div className="px-4 pt-1 pb-4">{children}</div> : null}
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
      <p role="alert" className="text-sm text-destructive">
        The code couldn&apos;t be made. Share the password instead.
      </p>
    )
  }
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <div className="size-56 overflow-hidden rounded-xl border bg-white">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element -- made on this phone (data: URL)
          <img src={src} alt={`QR code to join ${info.ssid}`} width={224} height={224} className="size-full" />
        ) : null}
      </div>
      <p className="text-sm text-muted-foreground">Point the other phone&apos;s camera at this code to join.</p>
    </div>
  )
}
