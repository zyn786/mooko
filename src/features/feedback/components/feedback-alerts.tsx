"use client"

import { useState, useTransition } from "react"
import { BellIcon, BellOffIcon, MailIcon, MailWarningIcon, StarIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { saveFeedbackAlerts } from "@/features/settings/actions"
import type { NotificationPrefs } from "@/features/settings/schemas"

/**
 * "Email alerts" on the Feedback page: when Mooko emails the owners and managers about new
 * feedback. Each switch saves as soon as it changes; a refused save puts it back.
 */
export function FeedbackAlerts({
  restaurantId,
  prefs: initial,
  emailConfigured,
}: {
  restaurantId: string
  prefs: NotificationPrefs
  emailConfigured: boolean
}) {
  const [prefs, setPrefs] = useState(initial)
  const [pending, startTransition] = useTransition()

  function save(next: NotificationPrefs) {
    const before = prefs
    setPrefs(next)
    startTransition(async () => {
      const result = await saveFeedbackAlerts({ restaurantId, ...next })
      if (result.ok) toast.success(result.message ?? "Saved.")
      else {
        setPrefs(before)
        toast.error(result.error)
      }
    })
  }

  const Icon = prefs.feedbackEmail ? BellIcon : BellOffIcon
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" className="h-11 bg-white">
          <Icon aria-hidden /> Email alerts
          <span className="text-muted-foreground">{prefs.feedbackEmail ? (prefs.feedbackLowOnly ? "1–3 ★" : "On") : "Off"}</span>
        </Button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="safe-pb mx-auto max-h-[92dvh] max-w-lg gap-0 overflow-y-auto overscroll-contain rounded-t-3xl border-0"
      >
        <SheetHeader className="px-4 pt-5 pb-3 text-left sm:px-6">
          <SheetTitle className="text-lg font-bold">Email alerts</SheetTitle>
          <SheetDescription>Emails go to every active owner and manager. New feedback always shows here.</SheetDescription>
        </SheetHeader>
        <div className="space-y-3 px-4 pb-6 sm:px-6" aria-busy={pending}>
          {!emailConfigured ? (
            <p className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-950 ring-1 ring-amber-200">
              <MailWarningIcon className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden />
              Email delivery isn&apos;t set up on this server yet, so nothing is sent for now. Your choices are still saved.
            </p>
          ) : null}
          <div className="overflow-hidden rounded-xl border">
            <label className="flex min-h-16 cursor-pointer items-center gap-3 bg-white px-4 py-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted">
                <MailIcon className="size-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1 text-sm font-medium">Email me when guests send feedback</span>
              <Switch
                checked={prefs.feedbackEmail}
                disabled={pending}
                onCheckedChange={(v) => save({ ...prefs, feedbackEmail: v })}
                aria-label="Email me when guests send feedback"
              />
            </label>
            <label
              className={cn(
                "flex min-h-16 items-center gap-3 border-t bg-muted/40 px-4 py-3",
                prefs.feedbackEmail ? "cursor-pointer" : "opacity-60",
              )}
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-lg border bg-white">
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
                disabled={pending || !prefs.feedbackEmail}
                onCheckedChange={(v) => save({ ...prefs, feedbackLowOnly: v })}
                aria-label="Only for 1–3 star feedback"
              />
            </label>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
