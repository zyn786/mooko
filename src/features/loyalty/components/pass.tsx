"use client"

import { useEffect, type ReactNode } from "react"
import { Loader2Icon, Maximize2Icon, RefreshCwIcon } from "lucide-react"
import { cn } from "cn"
import { GuestSheet } from "@/features/public-page/components/guest-sheet"
import type { LiveCode } from "../use-live-code"

function Qr({ live, className }: { live: LiveCode; className: string }) {
  return (
    <span className={cn("grid aspect-square place-items-center", className)}>
      {live.code ? (
        // eslint-disable-next-line @next/next/no-img-element -- data: URL generated on the server
        <img src={live.code.qr} alt="Your card's QR code" className="size-full" />
      ) : live.error ? null : (
        <Loader2Icon className="size-6 animate-spin text-muted-foreground motion-reduce:animate-none" aria-label="Loading your code" />
      )}
    </span>
  )
}

function Problem({ live }: { live: LiveCode }) {
  return (
    <div className="grid justify-items-center gap-3 px-2 py-6 text-center">
      <p role="alert" className="text-sm text-destructive">
        {live.error}
      </p>
      <button
        type="button"
        onClick={live.retry}
        className="pressable inline-flex h-11 items-center gap-2 rounded-full bg-muted px-5 text-sm font-semibold text-foreground"
      >
        <RefreshCwIcon className="size-4" aria-hidden />
        Try again
      </button>
    </div>
  )
}

/** With a reward waiting, the code is what matters: it sits on the card itself. A tap makes it bigger. */
export function CodePanel({ live, title, onOpen }: { live: LiveCode; title: string; onOpen: () => void }) {
  if (live.error) {
    return (
      <div className="rounded-2xl bg-white text-foreground">
        <Problem live={live} />
      </div>
    )
  }
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-haspopup="dialog"
      className="pressable relative grid w-full justify-items-center gap-1 rounded-2xl bg-white px-4 pt-3 pb-4 text-center text-foreground"
    >
      <Qr live={live} className="w-44" />
      <span className="font-heading font-semibold tracking-tight text-balance break-words">{title}</span>
      <span className="font-mono text-lg font-semibold tracking-[0.2em]">{live.code?.code ?? " "}</span>
      <span className="sr-only">Make the code bigger</span>
      <Maximize2Icon className="absolute top-3 right-3 size-4 text-muted-foreground" aria-hidden />
    </button>
  )
}

export type Pass = { title: string; expiry?: { text: string; soon: boolean } }

/** The code full size, for a stamp or a reward. The phone stays bright while it is open. */
export function PassSheet({
  pass,
  live,
  onClose,
  children,
}: {
  pass: Pass | null
  live: LiveCode
  onClose: () => void
  /** Above the code: which café's card this is, for a guest with several. */
  children?: ReactNode
}) {
  const open = pass !== null
  useEffect(() => {
    if (!open || !("wakeLock" in navigator)) return
    let lock: WakeLockSentinel | null = null
    let closed = false
    navigator.wakeLock.request("screen").then(
      (l) => {
        if (closed) void l.release()
        else lock = l
      },
      () => {}, // Battery saver, or not supported: the code works all the same.
    )
    return () => {
      closed = true
      void lock?.release()
    }
  }, [open])

  return (
    <GuestSheet open={open} onOpenChange={(o) => !o && onClose()} title={pass?.expiry ? pass.title : "Your pass"}>
      {pass ? (
        <div className="grid gap-5 p-5 pt-7 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <div className="pr-14">
            <h2 className="font-heading text-[1.375rem] leading-7 font-bold tracking-tight text-pretty break-words">{pass.title}</h2>
            <p className="mt-0.5 text-[0.9375rem] text-muted-foreground">
              {pass.expiry ? "Show this to staff to use it." : "Show this at the counter after you order."}
            </p>
            {pass.expiry ? (
              <p className={cn("text-[0.8125rem]", pass.expiry.soon ? "font-semibold text-warning" : "text-muted-foreground")}>{pass.expiry.text}</p>
            ) : null}
          </div>
          {children}
          <div className="grid justify-items-center gap-2 rounded-2xl border bg-white p-5">
            {live.error ? (
              <Problem live={live} />
            ) : (
              <>
                <Qr live={live} className="w-full max-w-60" />
                <p className="text-center">
                  <span className="block text-xs text-muted-foreground">Or tell staff this code</span>
                  <span className="font-mono text-2xl font-semibold tracking-[0.2em]">{live.code?.code ?? " "}</span>
                </p>
              </>
            )}
          </div>
          <p className="text-center text-[0.8125rem] text-muted-foreground">
            The code changes every few minutes. {pass.expiry ? "Staff confirm before the reward is used." : "Your card updates once staff confirm."}
          </p>
        </div>
      ) : null}
    </GuestSheet>
  )
}
