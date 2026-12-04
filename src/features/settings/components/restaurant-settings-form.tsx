"use client"

import { useEffect, useState, useTransition } from "react"
import { BellIcon, ClockIcon, GlobeIcon, Loader2Icon, LockIcon, MailIcon, MailWarningIcon, StarIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { SUPPORT_EMAIL } from "@/config/site"
import { saveRestaurantSettings } from "../actions"
import type { NotificationPrefs } from "../schemas"

const COUNTRY_NAMES: Record<string, string> = { PK: "Pakistan" }

/** "2:41 PM · Tue · GMT+5" for a time zone. Client-only (after mount) so SSR and hydration match. */
function useZoneClock(timeZone: string) {
  const [text, setText] = useState<string | null>(null)
  useEffect(() => {
    const format = () => {
      try {
        const parts = new Intl.DateTimeFormat("en-US", {
          timeZone,
          hour: "numeric",
          minute: "2-digit",
          weekday: "short",
          timeZoneName: "shortOffset",
        }).formatToParts(new Date())
        const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ""
        setText(`${get("hour")}:${get("minute")} ${get("dayPeriod")} · ${get("weekday")} · ${get("timeZoneName")}`)
      } catch {
        setText(null)
      }
    }
    format()
    const id = window.setInterval(format, 30_000)
    return () => window.clearInterval(id)
  }, [timeZone])
  return text
}

function SectionIcon({ children }: { children: React.ReactNode }) {
  return <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-black text-brand-lime">{children}</span>
}

export function RestaurantSettingsForm({
  restaurantId,
  timezone: initialTz,
  currency,
  country,
  notifications: initialPrefs,
  emailConfigured,
  zones,
}: {
  restaurantId: string
  timezone: string
  currency: string
  country: string
  notifications: NotificationPrefs
  emailConfigured: boolean
  /** Computed on the server so SSR and hydration render the same options. */
  zones: string[]
}) {
  // `saved` is the last state the server accepted; the form is dirty when it differs.
  const [saved, setSaved] = useState({ timezone: initialTz, prefs: initialPrefs })
  const [timezone, setTimezone] = useState(initialTz)
  const [prefs, setPrefs] = useState(initialPrefs)
  const [pending, startTransition] = useTransition()
  const clock = useZoneClock(timezone)
  const dirty =
    timezone !== saved.timezone ||
    prefs.feedbackEmail !== saved.prefs.feedbackEmail ||
    prefs.feedbackLowOnly !== saved.prefs.feedbackLowOnly

  function save() {
    startTransition(async () => {
      const result = await saveRestaurantSettings({ restaurantId, timezone, notifications: prefs })
      if (result.ok) {
        setSaved({ timezone, prefs })
        toast.success(result.message ?? "Saved.")
      } else toast.error(result.error)
    })
  }

  function discard() {
    setTimezone(saved.timezone)
    setPrefs(saved.prefs)
  }

  return (
    <div className="space-y-6">
      <Card className="rise [--i:1]">
        <CardHeader className="flex flex-row items-start gap-3">
          <SectionIcon>
            <GlobeIcon className="size-4" aria-hidden />
          </SectionIcon>
          <div>
            <CardTitle>Region</CardTitle>
            <CardDescription>Used for opening hours, &ldquo;open now&rdquo; and daily analytics.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <FormField id="timezone" label="Time zone">
            <select
              id="timezone"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="h-11 w-full rounded-xl border bg-white px-3 text-base focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:max-w-md"
            >
              {zones.map((z) => (
                <option key={z} value={z}>
                  {z.replace(/_/g, " ")}
                </option>
              ))}
            </select>
          </FormField>
          <p className="-mt-2 flex min-h-5 items-center gap-1.5 text-sm text-muted-foreground" aria-live="polite">
            <ClockIcon className="size-3.5 shrink-0" aria-hidden />
            {clock ? (
              <span>
                Local time there: <span className="font-medium text-foreground tabular-nums">{clock}</span>
              </span>
            ) : (
              <span>Local time appears here.</span>
            )}
          </p>
          <dl className="grid gap-3 sm:grid-cols-2">
            {[
              ["Currency", currency],
              ["Country", COUNTRY_NAMES[country] ?? country],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-3 rounded-xl bg-muted/60 px-4 py-3">
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
                <LockIcon className="size-4 shrink-0 text-muted-foreground" aria-label="Locked" />
              </div>
            ))}
          </dl>
          <p className="text-xs text-muted-foreground">
            Currency and country are locked so prices and reports stay consistent. To change them, email{" "}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-foreground underline underline-offset-2">
              {SUPPORT_EMAIL}
            </a>
            .
          </p>
        </CardContent>
      </Card>

      <Card className="rise [--i:2]">
        <CardHeader className="flex flex-row items-start gap-3">
          <SectionIcon>
            <BellIcon className="size-4" aria-hidden />
          </SectionIcon>
          <div>
            <CardTitle>Notifications</CardTitle>
            <CardDescription>Emails go to every active owner and manager of this restaurant.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {!emailConfigured ? (
            <p className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-950 ring-1 ring-amber-200">
              <MailWarningIcon className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden />
              Email delivery isn&apos;t set up on this server yet, so nothing is sent for now. Your choices are still saved.
            </p>
          ) : null}
          <div className="overflow-hidden rounded-xl ring-1 ring-black/[0.06]">
            <label className="flex min-h-16 cursor-pointer items-center gap-3 bg-white px-4 py-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted">
                <MailIcon className="size-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">Email me when guests send feedback</span>
                <span className="block text-xs text-muted-foreground">New feedback always shows in your dashboard.</span>
              </span>
              <Switch
                checked={prefs.feedbackEmail}
                onCheckedChange={(v) => setPrefs((p) => ({ ...p, feedbackEmail: v }))}
                aria-label="Email me when guests send feedback"
              />
            </label>
            <label
              className={cn(
                "flex min-h-16 items-center gap-3 border-t bg-muted/40 py-3 pr-4 pl-4 sm:pl-16",
                prefs.feedbackEmail ? "cursor-pointer" : "opacity-60",
              )}
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white ring-1 ring-black/[0.06] sm:hidden">
                <StarIcon className="size-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">Only for 1–3 star feedback</span>
                <span className="block text-xs text-muted-foreground">
                  {prefs.feedbackEmail ? "Skip emails for 4 and 5 star feedback." : "Turn on feedback emails to use this."}
                </span>
              </span>
              <Switch
                checked={prefs.feedbackLowOnly}
                disabled={!prefs.feedbackEmail}
                onCheckedChange={(v) => setPrefs((p) => ({ ...p, feedbackLowOnly: v }))}
                aria-label="Only for 1–3 star feedback"
              />
            </label>
          </div>
        </CardContent>
      </Card>

      {/* Save bar: same pattern as the profile page. Below lg it sits above the fixed tab bar. */}
      <div
        className={cn(
          "sticky bottom-[calc(3.5rem+max(0.25rem,env(safe-area-inset-bottom))+1px)] z-10 -mx-4 flex items-center gap-3 border-t border-brand-lime-strong/40 bg-brand-lime px-4 py-3 text-brand-black",
          "lg:bottom-4 lg:mx-0 lg:rounded-2xl lg:border-0 lg:px-6 lg:shadow-[0_8px_30px_rgb(0_0_0/0.12)] lg:ring-1 lg:ring-brand-lime-strong/40",
        )}
      >
        <p className="hidden min-w-0 flex-1 text-sm sm:block" aria-live="polite">
          {dirty ? (
            <span className="font-medium">You have unsaved changes</span>
          ) : (
            <span className="text-brand-black/70">All settings saved</span>
          )}
        </p>
        {dirty ? (
          <Button type="button" variant="ghost" className="min-h-12" disabled={pending} onClick={discard}>
            Discard
          </Button>
        ) : null}
        <Button type="button" size="lg" className="min-h-12 flex-1 sm:flex-none" onClick={save} disabled={pending || !dirty}>
          {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
          Save settings
        </Button>
      </div>
    </div>
  )
}
