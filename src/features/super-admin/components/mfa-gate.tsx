"use client"

import { useEffect, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Loader2Icon, ShieldCheckIcon } from "lucide-react"
import { PAGE_TITLE } from "@/components/dashboard/page-states"
import { FormError } from "@/components/ui/form-error"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { createClient } from "@/lib/supabase/client"

type State =
  | { step: "loading" }
  | { step: "enroll"; factorId: string; qr: string; secret: string }
  | { step: "verify"; factorId: string }
  | { step: "error"; message: string }

/**
 * Super Admin second factor (TOTP). Enrols an authenticator on first use, then
 * verifies a code to raise the session to AAL2. The database checks AAL2 too.
 */
export function MfaGate() {
  const router = useRouter()
  const [state, setState] = useState<State>({ step: "loading" })
  const [code, setCode] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    let cancelled = false
    async function init() {
      const supabase = createClient()
      const { data, error } = await supabase.auth.mfa.listFactors()
      if (cancelled) return
      if (error) return setState({ step: "error", message: "Could not load your security settings." })

      const verified = data.totp.find((f) => f.status === "verified")
      if (verified) return setState({ step: "verify", factorId: verified.id })

      // Remove abandoned, never-verified enrolments before starting a new one.
      for (const factor of data.all.filter((f) => f.status === "unverified")) {
        await supabase.auth.mfa.unenroll({ factorId: factor.id })
      }
      const enrolled = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "Mooko admin" })
      if (cancelled) return
      if (enrolled.error) return setState({ step: "error", message: "Could not start authenticator setup." })
      setState({
        step: "enroll",
        factorId: enrolled.data.id,
        qr: enrolled.data.totp.qr_code,
        secret: enrolled.data.totp.secret,
      })
    }
    void init()
    return () => {
      cancelled = true
    }
  }, [])

  function verify(factorId: string) {
    setError(null)
    if (!/^\d{6}$/.test(code.trim())) return setError("Enter the 6-digit code from your authenticator app.")
    startTransition(async () => {
      const supabase = createClient()
      const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.trim() })
      if (error) return setError("That code didn't work. Wait for a new code and try again.")
      router.refresh()
    })
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl border bg-white p-6 sm:p-8">
      <span className="grid size-12 place-items-center rounded-full bg-brand-black text-brand-lime">
        <ShieldCheckIcon className="size-6" aria-hidden />
      </span>
      <h1 className={`mt-4 ${PAGE_TITLE}`}>Two-factor verification</h1>

      {state.step === "loading" ? (
        <div className="mt-6 flex items-center gap-2 text-muted-foreground">
          <Loader2Icon className="size-4 animate-spin" aria-hidden /> Loading…
        </div>
      ) : null}

      {state.step === "error" ? (
        <div className="mt-6">
          <FormError message={state.message} />
        </div>
      ) : null}

      {state.step === "enroll" ? (
        <div className="mt-2 space-y-4">
          <p className="text-muted-foreground">
            Super Admin access requires an authenticator app (Google Authenticator, 1Password, Authy…). Scan this QR code, then
            enter the 6-digit code.
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element -- QR is an inline data URL from Supabase */}
          <img src={state.qr} alt="Authenticator QR code" className="mx-auto size-48 rounded-lg border p-2" />
          <p className="text-center text-xs break-all text-muted-foreground">
            Can&apos;t scan? Enter this key: <span className="font-mono text-foreground">{state.secret}</span>
          </p>
          {/* Supabase shows a factor's secret only when it is created, so an unfinished setup can't be
              resumed: each visit starts a fresh one. Say so, so an earlier scan isn't a mystery. */}
          <p className="rounded-xl bg-muted px-3 py-2 text-xs text-muted-foreground">
            Finish setup on this screen. Leaving it starts a new code next time; if you scanned an earlier one, delete that
            &ldquo;Mooko admin&rdquo; entry in your app.
          </p>
        </div>
      ) : null}

      {state.step === "verify" ? (
        <p className="mt-2 text-muted-foreground">Enter the 6-digit code from your authenticator app.</p>
      ) : null}

      {state.step === "enroll" || state.step === "verify" ? (
        <form
          className="mt-6 space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            verify(state.factorId)
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="mfa-code">Authenticator code</Label>
            <Input
              id="mfa-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              autoFocus
              className="h-14 text-center font-heading text-2xl tracking-[0.4em]"
            />
          </div>
          <FormError message={error} />
          <Button type="submit" size="lg" className="h-12 w-full" disabled={pending}>
            {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            Verify
          </Button>
        </form>
      ) : null}
    </div>
  )
}
