"use client"

import { useState } from "react"
import { CheckIcon, CopyIcon, EyeIcon, EyeOffIcon, Loader2Icon, LockIcon, WifiIcon } from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { SwapLabel } from "@/components/ui/swap-label"
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { ActionTile } from "./action-tile"

type WifiInfo = { ssid: string; security: string; password: string | null }

const SECURITY_LABEL: Record<string, string> = {
  WPA: "WPA / WPA2 / WPA3",
  WEP: "WEP",
  nopass: "Open network",
}

export function WifiButton({ restaurantId, tileClassName }: { restaurantId: string; tileClassName?: string }) {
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
        <ActionTile icon={<WifiIcon aria-hidden />} label="Wi-Fi" hint="Tap for password" className={tileClassName} />
      </SheetTrigger>
      <SheetContent side="bottom" className="safe-pb mx-auto max-w-lg gap-0 rounded-t-[28px] border-0">
        <div aria-hidden className="mx-auto mt-3 h-1 w-9 rounded-full bg-muted" />
        <SheetHeader className="px-6 pt-3 pb-2">
          <SheetTitle className="flex items-center gap-2 text-xl font-bold">
            <span aria-hidden className="size-2 rounded-full bg-brand-lime-strong" /> Guest Wi-Fi
          </SheetTitle>
          <SheetDescription className="sr-only">Network name and password for the guest Wi-Fi.</SheetDescription>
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
              <div className="rise flex items-center gap-3 rounded-2xl bg-muted/70 p-4">
                <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white shadow-sm">
                  <WifiIcon className="size-6" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">Network name</p>
                  <p className="font-heading text-lg font-semibold break-all">{info.ssid}</p>
                </div>
              </div>

              {info.password ? (
                <div className="rise rounded-2xl bg-muted/70 p-4 [--i:1]">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">Password</p>
                    <button
                      type="button"
                      onClick={() => setRevealed((v) => !v)}
                      aria-pressed={revealed}
                      className="-my-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-muted-foreground hover:text-foreground"
                    >
                      {revealed ? <EyeOffIcon className="size-4" aria-hidden /> : <EyeIcon className="size-4" aria-hidden />}
                      {revealed ? "Hide" : "Show"}
                      <span className="sr-only"> password</span>
                    </button>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-3">
                    <p className={cn("min-w-0 font-mono text-xl font-semibold break-all", revealed && "select-all")}>
                      {revealed ? info.password : <span aria-label="Hidden password">••••••••••</span>}
                    </p>
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-muted-foreground">
                      <LockIcon className="size-3.5" aria-hidden /> {SECURITY_LABEL[info.security] ?? info.security}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="rounded-2xl bg-muted/70 p-4 text-sm">
                  {SECURITY_LABEL[info.security] ?? info.security} — no password needed.
                </p>
              )}

              {info.password ? (
                <Button
                  type="button"
                  size="lg"
                  className={cn(
                    "min-h-13 w-full rounded-2xl text-base",
                    copied && "bg-brand-lime text-brand-black hover:bg-brand-lime-strong",
                  )}
                  onClick={() => void copyPassword()}
                >
                  {copied ? <CheckIcon key="ok" className="pop" aria-hidden /> : <CopyIcon key="copy" aria-hidden />}
                  <SwapLabel swapped={copied} base="Copy Password" alt="Password copied" />
                </Button>
              ) : null}
              <p className="sr-only" aria-live="polite">
                {copied ? "Password copied" : ""}
              </p>
              <p className="px-1 text-sm leading-relaxed text-muted-foreground">
                Open Wi-Fi in your phone&apos;s settings, choose <span className="font-medium text-foreground">{info.ssid}</span>
                {info.password ? " and paste the password." : "."}
              </p>
            </>
          ) : null}
          <SheetClose asChild>
            <Button type="button" variant="ghost" className="min-h-11 w-full text-muted-foreground">
              Done
            </Button>
          </SheetClose>
        </div>
      </SheetContent>
    </Sheet>
  )
}
