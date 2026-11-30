"use client"

import { useState, useTransition } from "react"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { saveRestaurantSettings } from "../actions"
import type { NotificationPrefs } from "../schemas"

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
  const [timezone, setTimezone] = useState(initialTz)
  const [prefs, setPrefs] = useState(initialPrefs)
  const [pending, startTransition] = useTransition()

  function save() {
    startTransition(async () => {
      const result = await saveRestaurantSettings({ restaurantId, timezone, notifications: prefs })
      if (result.ok) toast.success(result.message ?? "Saved.")
      else toast.error(result.error)
    })
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Region</CardTitle>
          <CardDescription>Used for opening hours, &ldquo;open now&rdquo; and daily analytics.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-3">
          <FormField id="timezone" label="Time zone">
            <select
              id="timezone"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="h-11 w-full rounded-md border bg-white px-3 text-base"
            >
              {zones.map((z) => (
                <option key={z} value={z}>
                  {z.replace(/_/g, " ")}
                </option>
              ))}
            </select>
          </FormField>
          <FormField id="currency" label="Currency" hint="Contact Mooko support to change.">
            <p id="currency" className="flex h-11 items-center rounded-md border bg-muted px-3">
              {currency}
            </p>
          </FormField>
          <FormField id="country" label="Country" hint="Contact Mooko support to change.">
            <p id="country" className="flex h-11 items-center rounded-md border bg-muted px-3">
              {country === "PK" ? "Pakistan" : country}
            </p>
          </FormField>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Notifications</CardTitle>
          <CardDescription>
            Emails go to every active owner and manager of this restaurant.
            {!emailConfigured ? " Email delivery isn't set up on this server yet, so nothing is sent for now." : ""}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-1">
          <label className="flex min-h-14 items-center justify-between gap-4 border-b py-2">
            <span>
              <span className="block text-sm font-medium">Email me when guests send feedback</span>
              <span className="block text-xs text-muted-foreground">New feedback always shows in your dashboard.</span>
            </span>
            <Switch
              checked={prefs.feedbackEmail}
              onCheckedChange={(v) => setPrefs((p) => ({ ...p, feedbackEmail: v }))}
              aria-label="Email me when guests send feedback"
            />
          </label>
          <label className="flex min-h-14 items-center justify-between gap-4 py-2">
            <span>
              <span className="block text-sm font-medium">Only for 1–3 star feedback</span>
              <span className="block text-xs text-muted-foreground">Skip emails for 4 and 5 star feedback.</span>
            </span>
            <Switch
              checked={prefs.feedbackLowOnly}
              disabled={!prefs.feedbackEmail}
              onCheckedChange={(v) => setPrefs((p) => ({ ...p, feedbackLowOnly: v }))}
              aria-label="Only for 1–3 star feedback"
            />
          </label>
        </CardContent>
      </Card>

      <Button type="button" size="lg" className="h-12" onClick={save} disabled={pending}>
        {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
        Save settings
      </Button>
    </div>
  )
}
