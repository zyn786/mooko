"use client"

import { useState, useTransition } from "react"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { notifyPreviewSaved, usePreviewDirty } from "@/components/dashboard/preview-events"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { saveSections } from "../actions"
import { SECTION_KEYS, SECTION_LABELS, type SectionVisibility } from "../schemas"

export function SectionsForm({ restaurantId, initial }: { restaurantId: string; initial: SectionVisibility }) {
  const [sections, setSections] = useState(initial)
  usePreviewDirty("sections", JSON.stringify(sections) !== JSON.stringify(initial))
  const [pending, startTransition] = useTransition()

  function save() {
    startTransition(async () => {
      const result = await saveSections({ restaurantId, sections })
      if (result.ok) {
        toast.success(result.message ?? "Saved.")
        notifyPreviewSaved()
      } else toast.error(result.error)
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Page sections</CardTitle>
        <CardDescription>Choose what guests see. Empty sections are hidden automatically.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-1">
        {SECTION_KEYS.map((key) => (
          <label key={key} className="flex min-h-14 items-center justify-between gap-4 border-b py-2 last:border-0">
            <span>
              <span className="block text-sm font-medium">{SECTION_LABELS[key].label}</span>
              <span className="block text-xs text-muted-foreground">{SECTION_LABELS[key].hint}</span>
            </span>
            <Switch
              checked={sections[key]}
              onCheckedChange={(v) => setSections((s) => ({ ...s, [key]: v }))}
              aria-label={SECTION_LABELS[key].label}
            />
          </label>
        ))}
        <div className="pt-4">
          <Button type="button" className="min-h-11" onClick={save} disabled={pending}>
            {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            Save sections
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
