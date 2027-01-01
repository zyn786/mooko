"use client"

import { useRef, useState, useTransition } from "react"
import Link from "next/link"
import { ClockIcon, WifiIcon } from "lucide-react"
import { cn } from "cn"
import { saveOpeningHours, saveWifi } from "@/features/public-page/actions"
import { DAY_LABELS, DAYS, type DayKey } from "@/features/public-page/hours-core"
import { HOURS_PRESETS, hoursToPlan, planToHours } from "../setup"
import { Chip, DockButton, FieldError, IconTile, SETUP_FIELD, SetupShell, StepHead } from "./setup-parts"
import type { SetupData, StepNav } from "./setup-wizard"

const WIFI_FIELD = cn(SETUP_FIELD, "border-transparent bg-white")
type Errors = { ssid?: string; password?: string; hours?: string; form?: string }

/** Wi-Fi and hours. Either can be left empty; only what was changed is saved. */
export function WifiStep({ nav, data }: { nav: StepNav; data: SetupData }) {
  const { place, wifi } = data
  const saved = hoursToPlan(data.hours)
  const plan = saved === "mixed" ? null : saved
  const [ssid, setSsid] = useState(wifi?.ssid ?? "")
  const [password, setPassword] = useState("")
  const [times, setTimes] = useState({ open: plan?.open ?? "", close: plan?.close ?? "" })
  const [custom, setCustom] = useState(Boolean(plan && !HOURS_PRESETS.some((p) => p.open === plan.open && p.close === plan.close)))
  const [closed, setClosed] = useState<DayKey[]>(plan?.closed ?? [])
  const [errors, setErrors] = useState<Errors>({})
  const [saving, startSaving] = useTransition()
  const ssidRef = useRef<HTMLInputElement>(null)
  const openRef = useRef<HTMLInputElement>(null)
  const chosen = custom || Boolean(times.open)

  function save() {
    const wifiChanged = ssid.trim() !== (wifi?.ssid ?? "") || Boolean(password)
    const found: Errors = {}
    if (wifiChanged && !ssid.trim()) found.ssid = wifi ? "Add the network name, or skip for now." : "Add the network name too."
    if (custom && !(times.open && times.close)) found.hours = "Set both times, or pick a preset."
    else if (custom && times.open === times.close) found.hours = "Opening and closing time can't be the same."
    else if (chosen && closed.length === DAYS.length) found.hours = "Leave at least one day open."
    setErrors(found)
    if (found.ssid) return ssidRef.current?.focus()
    if (found.hours) return openRef.current?.focus()

    startSaving(async () => {
      if (wifiChanged) {
        const result = await saveWifi({
          restaurantId: place.id,
          ssid,
          password,
          // No password typed and none saved: an open network.
          security: password ? (wifi?.security === "WEP" ? "WEP" : "WPA") : wifi?.hasPassword ? wifi.security : "nopass",
          isVisible: wifi?.isVisible ?? true,
        })
        if (!result.ok) {
          setErrors({ ...result.fieldErrors, form: result.fieldErrors ? undefined : result.error })
          return
        }
        setPassword("")
      }
      const next = chosen ? { ...times, closed } : null
      const same = plan && next && plan.open === next.open && plan.close === next.close && plan.closed.join() === next.closed.join()
      if (next && !same) {
        const result = await saveOpeningHours({ restaurantId: place.id, hours: planToHours(next) })
        if (!result.ok) return setErrors({ hours: result.error })
      }
      nav.next()
    })
  }

  return (
    <SetupShell
      step="wifi"
      done={nav.done}
      onBack={nav.back}
      onSkip={nav.next}
      dock={
        <DockButton onClick={save} busy={saving}>
          {saving ? "Saving…" : "Continue"}
        </DockButton>
      }
    >
      <StepHead
        title={
          <>
            Share your <span className="whitespace-nowrap">Wi-Fi.</span>
          </>
        }
      >
        Guests get it in one tap.
      </StepHead>

      <section aria-labelledby="setup-wifi" className="rounded-3xl bg-brand-lime p-4">
        <div className="flex items-center gap-3">
          <IconTile icon={WifiIcon} />
          <h2 id="setup-wifi" className="setup-h2">
            Guest Wi-Fi
          </h2>
        </div>
        <div className="mt-4 flex flex-col gap-2">
          <input
            ref={ssidRef}
            aria-label="Network name"
            autoComplete="off"
            maxLength={32}
            value={ssid}
            onChange={(e) => {
              setSsid(e.target.value)
              setErrors((old) => ({ ...old, ssid: undefined }))
            }}
            placeholder="Network name"
            aria-invalid={errors.ssid ? true : undefined}
            aria-describedby={errors.ssid ? "setup-ssid-error" : undefined}
            className={WIFI_FIELD}
          />
          <FieldError id="setup-ssid-error">{errors.ssid}</FieldError>
          <input
            aria-label="Wi-Fi password"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={63}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              setErrors((old) => ({ ...old, password: undefined }))
            }}
            placeholder={wifi?.hasPassword ? "Saved. Type to change" : "Password"}
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={errors.password ? "setup-password-error" : undefined}
            className={WIFI_FIELD}
          />
          <FieldError id="setup-password-error">{errors.password}</FieldError>
        </div>
        <p className="mt-2.5 text-sm">Guests will see this. Use your guest network.</p>
      </section>

      <section aria-labelledby="setup-hours" className="setup-card p-4">
        <div className="flex items-center gap-3">
          <IconTile icon={ClockIcon} />
          <h2 id="setup-hours" className="setup-h2">
            Opening hours
          </h2>
        </div>
        {saved === "mixed" ? (
          <p className="mt-3 text-sm text-muted-foreground">
            You have different hours on some days. Picking one here replaces them;{" "}
            <Link href="/dashboard/profile?tab=hours" className="font-medium text-foreground underline underline-offset-4">
              edit them by day
            </Link>{" "}
            instead.
          </p>
        ) : null}
        <div className="mt-4 grid grid-cols-2 gap-2">
          {HOURS_PRESETS.map((p) => {
            const on = !custom && times.open === p.open && times.close === p.close
            return (
              <Chip
                key={p.label}
                on={on}
                onClick={() => {
                  setCustom(false)
                  setTimes(on ? { open: "", close: "" } : { open: p.open, close: p.close })
                  setErrors({})
                }}
              >
                {p.label}
              </Chip>
            )
          })}
          <Chip
            on={custom}
            className="col-span-2"
            onClick={() => {
              if (custom) setTimes({ open: "", close: "" })
              setCustom(!custom)
              setErrors({})
            }}
          >
            Set my own
          </Chip>
        </div>
        {custom ? (
          <div className="mt-3 grid grid-cols-2 gap-2">
            {(["open", "close"] as const).map((k) => (
              <div key={k} className="min-w-0">
                <label htmlFor={`setup-${k}`} className="mb-1 block font-semibold">
                  {k === "open" ? "Opens" : "Closes"}
                </label>
                <input
                  ref={k === "open" ? openRef : undefined}
                  id={`setup-${k}`}
                  type="time"
                  value={times[k]}
                  onChange={(e) => setTimes({ ...times, [k]: e.target.value })}
                  className={cn(SETUP_FIELD, "px-3")}
                />
              </div>
            ))}
          </div>
        ) : null}
        <FieldError id="setup-hours-error">{errors.hours}</FieldError>
        {chosen ? (
          <fieldset className="mt-4">
            <legend className="mb-2 font-semibold">Any day off?</legend>
            <div className="grid grid-cols-7 gap-1">
              {DAYS.map((d) => {
                const off = closed.includes(d)
                return (
                  <button
                    key={d}
                    type="button"
                    aria-label={`Closed on ${DAY_LABELS[d]}`}
                    aria-pressed={off}
                    onClick={() => setClosed(DAYS.filter((x) => (x === d ? !off : closed.includes(x))))}
                    className={cn(
                      "pressable h-12 rounded-2xl text-[0.8125rem] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
                      off ? "bg-brand-black text-white line-through" : "border bg-background",
                    )}
                  >
                    {DAY_LABELS[d].slice(0, 3)}
                  </button>
                )
              })}
            </div>
          </fieldset>
        ) : null}
      </section>
      <FieldError id="setup-form-error">{errors.form}</FieldError>
    </SetupShell>
  )
}
