"use client"

import { useEffect, useState, useTransition } from "react"
import { ClockIcon, Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { saveRestaurantSettings } from "../actions"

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

/** Profile → Hours: the restaurant's time zone (opening hours, "open now" and daily analytics). */
export function TimeZoneForm({
  restaurantId,
  timezone: initialTz,
  zones,
}: {
  restaurantId: string
  timezone: string
  /** Computed on the server so SSR and hydration render the same options. */
  zones: string[]
}) {
  // `saved` is the last time zone the server accepted; the form is dirty when it differs.
  const [saved, setSaved] = useState(initialTz)
  const [timezone, setTimezone] = useState(initialTz)
  const [pending, startTransition] = useTransition()
  const clock = useZoneClock(timezone)
  const dirty = timezone !== saved

  function save() {
    startTransition(async () => {
      const result = await saveRestaurantSettings({ restaurantId, timezone })
      if (result.ok) {
        setSaved(timezone)
        toast.success(result.message ?? "Saved.")
      } else toast.error(result.error)
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Time zone</CardTitle>
        <CardDescription>Your hours, &ldquo;open now&rdquo; and daily analytics use it.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <FormField id="timezone" label="Time zone">
          <select
            id="timezone"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="h-12 w-full rounded-xl border bg-white px-3 text-base focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:max-w-md"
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
        <div className="flex flex-wrap gap-3">
          <Button type="button" className="h-12" onClick={save} disabled={pending || !dirty}>
            {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            Save time zone
          </Button>
          {dirty ? (
            <Button type="button" variant="ghost" className="h-12" disabled={pending} onClick={() => setTimezone(saved)}>
              Discard
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}
