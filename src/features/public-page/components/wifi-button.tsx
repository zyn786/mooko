"use client"

import { useState } from "react"
import { CheckIcon, CopyIcon, EyeIcon, EyeOffIcon, KeyRoundIcon, Loader2Icon, LockIcon, RouterIcon, WifiIcon } from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { StableText } from "@/components/ui/stable-text"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { ActionTile } from "./action-tile"

type WifiInfo = { ssid: string; security: string; password: string | null }

const SECURITY_LABEL: Record<string, string> = {
  WPA: "WPA / WPA2 / WPA3",
  WEP: "WEP",
  nopass: "Open network",
}

export function WifiButton({
  restaurantId,
  networkName,
  tileClassName,
}: {
  restaurantId: string
  /** Shown under "Wi-Fi" on the tile; the password is fetched only when the sheet opens. */
  networkName?: string | null
  tileClassName?: string
}) {
  const [info, setInfo] = useState<WifiInfo | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const [revealed, setRevealed] = useState(false)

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
      setTimeout(() => setCopied(false), 2500)
    } catch {
      setRevealed(true)
      setError("Couldn't copy automatically — select the password and copy it.")
    }
  }

  return (
    <Sheet
      onOpenChange={(open) => {
        if (open) void load()
        else setRevealed(false)
      }}
    >
      <SheetTrigger asChild>
        <ActionTile icon={<WifiIcon aria-hidden />} label="Wi-Fi" hint={networkName ?? "Free"} className={tileClassName} />
      </SheetTrigger>
      <SheetContent side="bottom" className="safe-pb mx-auto max-w-lg gap-0 rounded-t-3xl border-0">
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
        <div className="space-y-3 px-6 pb-6">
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
              {copied ? (
                <p className="rounded-xl bg-success/10 px-4 py-2.5 text-center text-sm font-medium text-success">
                  Now open Wi-Fi settings, pick <span className="font-semibold">{info.ssid}</span> and paste.
                </p>
              ) : null}
            </>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  )
}
