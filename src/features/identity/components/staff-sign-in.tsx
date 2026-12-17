"use client"

import { useCallback, useEffect, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { ChevronLeftIcon, DeleteIcon, LockIcon } from "lucide-react"
import { cn } from "cn"
import { pinSignInAction } from "../actions"

type Tile = { memberId: string; name: string; lockedUntil: string | null }

// Fixed zone so server and browser render the same text (business default, CLAUDE.md).
const timeFmt = new Intl.DateTimeFormat("en-PK", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Karachi" })
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"] as const

function initials(name: string) {
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "")).toUpperCase()
}

/** Name tiles, then a PIN pad. Submits on the 4th digit. */
export function StaffSignIn({ staff }: { staff: Tile[] }) {
  const router = useRouter()
  const [selected, setSelected] = useState<Tile | null>(null)
  const [pin, setPin] = useState("")
  const [message, setMessage] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const submit = useCallback(
    (member: Tile, value: string) => {
      startTransition(async () => {
        const result = await pinSignInAction({ memberId: member.memberId, pin: value })
        setPin("")
        switch (result.status) {
          case "ok":
            setMessage(null)
            router.refresh()
            return
          case "wrong":
            setMessage(
              result.attemptsLeft === 1
                ? "Wrong PIN. 1 try left before a 15-minute lock."
                : `Wrong PIN. ${result.attemptsLeft} tries left.`,
            )
            return
          case "locked":
            setMessage(
              `Too many wrong PINs. Locked until ${timeFmt.format(new Date(result.lockedUntil))}. A manager can unlock it in Team.`,
            )
            router.refresh()
            return
          case "rate_limited":
            setMessage("Too many tries on this device. Wait 15 minutes, then try again.")
            return
          case "not_allowed":
            setMessage(`${member.name} can't sign in on this device.`)
            return
          case "device_invalid":
            setMessage("This device is no longer registered.")
            router.refresh()
            return
          default:
            setMessage("Sign-in isn't available right now. Try again in a moment.")
        }
      })
    },
    [router],
  )

  const press = useCallback(
    (digit: string) => {
      if (!selected || pending || pin.length >= 4) return
      const next = pin + digit
      setMessage(null)
      setPin(next)
      if (next.length === 4) submit(selected, next)
    },
    [pending, pin, selected, submit],
  )

  const back = useCallback(() => setPin((p) => p.slice(0, -1)), [])

  // Hardware keyboards (tablet cases, desktop) work too.
  useEffect(() => {
    if (!selected) return
    function onKey(e: KeyboardEvent) {
      if (/^\d$/.test(e.key)) press(e.key)
      else if (e.key === "Backspace") back()
      else if (e.key === "Escape") setSelected(null)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [back, press, selected])

  if (!selected) {
    return (
      <div className="space-y-6">
        <div className="text-center">
          <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">Who&apos;s working?</h1>
          <p className="mt-2 text-muted-foreground">Tap your name, then enter your PIN.</p>
        </div>
        {staff.length === 0 ? (
          <p className="mx-auto max-w-md rounded-2xl border bg-white p-4 text-center text-sm text-muted-foreground">
            No staff can sign in here yet. An owner or manager adds counter staff in Team.
          </p>
        ) : (
          <ul className="mx-auto grid max-w-4xl grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {staff.map((s) => {
              // The server only sends lockedUntil while the lock is active.
              const locked = s.lockedUntil
              return (
                <li key={s.memberId}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelected(s)
                      setPin("")
                      setMessage(null)
                    }}
                    className="pressable flex min-h-32 w-full flex-col items-center justify-center gap-3 rounded-3xl border bg-white p-4 text-center hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-brand-black focus-visible:outline-none sm:min-h-40"
                  >
                    <span className="grid size-14 place-items-center rounded-full bg-brand-lime font-heading text-xl font-bold text-brand-black sm:size-16 sm:text-2xl">
                      {initials(s.name)}
                    </span>
                    <span className="w-full text-lg font-semibold break-words">{s.name}</span>
                    {locked ? (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <LockIcon className="size-3.5" aria-hidden /> Locked until {timeFmt.format(new Date(locked))}
                      </span>
                    ) : null}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-xs space-y-6">
      <button
        type="button"
        onClick={() => setSelected(null)}
        className="pressable -ml-2 flex min-h-11 items-center gap-1 rounded-xl px-2 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ChevronLeftIcon className="size-4" aria-hidden /> Not {selected.name}?
      </button>
      <div className="space-y-4 text-center">
        <h1 className="font-heading text-2xl font-bold tracking-tight break-words">Hi {selected.name}</h1>
        <p className="text-sm text-muted-foreground">Enter your 4-digit PIN</p>
        <div className="flex justify-center gap-4" aria-label={`${pin.length} of 4 digits entered`} role="img">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={cn("size-4 rounded-full border-2 border-brand-black", i < pin.length && "bg-brand-black")} />
          ))}
        </div>
        <p className="min-h-10 text-sm text-destructive" role="status" aria-live="polite">
          {pending ? <span className="text-muted-foreground">Checking…</span> : message}
        </p>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {KEYS.map((k) => (
          <PadKey key={k} label={k} onPress={() => press(k)} disabled={pending} />
        ))}
        <span aria-hidden />
        <PadKey label="0" onPress={() => press("0")} disabled={pending} />
        <button
          type="button"
          onClick={back}
          disabled={pending || pin.length === 0}
          aria-label="Delete last digit"
          className="pressable grid h-16 place-items-center rounded-2xl text-muted-foreground hover:bg-muted disabled:opacity-40"
        >
          <DeleteIcon className="size-6" aria-hidden />
        </button>
      </div>
      <p className="text-center text-sm text-muted-foreground">Forgot your PIN? Ask a manager to reset it in Team.</p>
    </div>
  )
}

function PadKey({ label, onPress, disabled }: { label: string; onPress: () => void; disabled: boolean }) {
  return (
    <button
      type="button"
      onClick={onPress}
      disabled={disabled}
      className="pressable h-16 rounded-2xl border bg-white font-heading text-2xl font-semibold hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-brand-black focus-visible:outline-none disabled:opacity-60"
    >
      {label}
    </button>
  )
}
