"use client"

import { useState, useTransition } from "react"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { notifyPreviewSaved, usePreviewDirty } from "@/components/dashboard/preview-events"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { saveOpeningHours } from "../actions"
import { DAYS, DAY_LABELS, type DayKey, type OpeningHours } from "../hours-core"

type Row = { open: boolean; from: string; to: string }

function toRows(hours: OpeningHours): Record<DayKey, Row> {
  return Object.fromEntries(
    DAYS.map((d) => {
      const first = hours[d]?.[0]
      return [d, { open: Boolean(first), from: first?.[0] ?? "09:00", to: first?.[1] ?? "22:00" }]
    }),
  ) as Record<DayKey, Row>
}

/** One opening interval per day in the V1 UI (the data model allows up to three). */
export function HoursForm({ restaurantId, initial }: { restaurantId: string; initial: OpeningHours }) {
  const [rows, setRows] = useState(() => toRows(initial))
  usePreviewDirty("hours", JSON.stringify(rows) !== JSON.stringify(toRows(initial)))
  const [pending, startTransition] = useTransition()

  const update = (day: DayKey, patch: Partial<Row>) => setRows((r) => ({ ...r, [day]: { ...r[day], ...patch } }))

  function save() {
    const hours = Object.fromEntries(DAYS.map((d) => [d, rows[d].open ? [[rows[d].from, rows[d].to]] : []])) as OpeningHours
    startTransition(async () => {
      const result = await saveOpeningHours({ restaurantId, hours })
      if (result.ok) {
        toast.success(result.message ?? "Saved.")
        notifyPreviewSaved()
      } else toast.error(result.error)
    })
  }

  function copyMondayToAll() {
    setRows((r) => Object.fromEntries(DAYS.map((d) => [d, { ...r.mon }])) as Record<DayKey, Row>)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Opening hours</CardTitle>
        <CardDescription>
          Closing after midnight? Enter it as is (e.g. 6:00 PM – 2:00 AM). Times use your restaurant&apos;s time zone.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-1">
        {DAYS.map((day) => {
          const row = rows[day]
          return (
            <div key={day} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b py-3 last:border-0">
              <label className="flex w-36 items-center gap-3">
                <Switch
                  checked={row.open}
                  onCheckedChange={(open) => update(day, { open })}
                  aria-label={`${DAY_LABELS[day]} open`}
                />
                <span className="text-sm font-medium">{DAY_LABELS[day]}</span>
              </label>
              {row.open ? (
                <div className="flex w-full min-w-0 items-center gap-2 sm:w-auto">
                  <Input
                    type="time"
                    value={row.from}
                    onChange={(e) => update(day, { from: e.target.value })}
                    aria-label={`${DAY_LABELS[day]} opens`}
                    className="h-11 min-w-0 flex-1 bg-white sm:w-32 sm:flex-none"
                    required
                  />
                  <span className="text-muted-foreground">–</span>
                  <Input
                    type="time"
                    value={row.to}
                    onChange={(e) => update(day, { to: e.target.value })}
                    aria-label={`${DAY_LABELS[day]} closes`}
                    className="h-11 min-w-0 flex-1 bg-white sm:w-32 sm:flex-none"
                    required
                  />
                </div>
              ) : (
                <span className="text-sm text-muted-foreground">Closed</span>
              )}
            </div>
          )
        })}
        <div className="flex flex-col gap-2 pt-4 sm:flex-row">
          <Button type="button" className="min-h-11" onClick={save} disabled={pending}>
            {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            Save hours
          </Button>
          <Button type="button" variant="outline" className="min-h-11 bg-white" onClick={copyMondayToAll}>
            Copy Monday to all days
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
