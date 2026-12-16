"use client"

import { useOptimistic, useTransition } from "react"
import { ChartNoAxesColumnIcon } from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { setWeeklyDigestAction } from "../actions"

/** The owner's own weekly summary email (V2, M7). Per person, on by default. */
export function WeeklyDigestSwitch({
  restaurantId,
  enabled,
  emailConfigured,
}: {
  restaurantId: string
  enabled: boolean
  emailConfigured: boolean
}) {
  const [pending, startTransition] = useTransition()
  const [on, setOn] = useOptimistic(enabled)
  return (
    <Card>
      <CardContent className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-muted">
          <ChartNoAxesColumnIcon className="size-4" aria-hidden />
        </span>
        <Label htmlFor="weekly-digest" className="min-w-0 flex-1 flex-col items-start gap-1 font-normal">
          <span className="font-medium">Weekly summary email</span>
          <span className="text-sm leading-snug text-muted-foreground">
            Mondays at 7 am: last week&apos;s guest visits, new and returning guests, stamps and rewards, compared with the week
            before. Only to you; other owners choose for themselves.
            {emailConfigured ? null : " Email delivery isn't set up on this server yet, so nothing is sent for now."}
          </span>
        </Label>
        <Switch
          id="weekly-digest"
          checked={on}
          disabled={pending}
          onCheckedChange={(v) =>
            startTransition(async () => {
              setOn(v)
              const result = await setWeeklyDigestAction({ restaurantId, enabled: v })
              if (!result.ok) toast.error(result.error)
            })
          }
        />
      </CardContent>
    </Card>
  )
}
