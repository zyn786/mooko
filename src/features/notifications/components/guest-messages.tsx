"use client"

import { useOptimistic, useTransition } from "react"
import { BellRingIcon } from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { setGuestRuleAction } from "../actions"

export type GuestMessage = {
  ruleKey: string
  name: string
  when: string
  engagement: boolean
  enabled: boolean
  preview: { title: string; body: string }
}

/** Owner switches for the push messages guests get (V2, M6), each with what the guest sees. */
export function GuestMessages({ restaurantId, messages }: { restaurantId: string; messages: GuestMessage[] }) {
  const [pending, startTransition] = useTransition()
  const [optimistic, setOptimistic] = useOptimistic(
    messages,
    (state, change: { ruleKey: string; enabled: boolean }) =>
      state.map((m) => (m.ruleKey === change.ruleKey ? { ...m, enabled: change.enabled } : m)),
  )

  const toggle = (ruleKey: string, enabled: boolean) =>
    startTransition(async () => {
      setOptimistic({ ruleKey, enabled })
      const result = await setGuestRuleAction({ restaurantId, ruleKey, enabled })
      if (!result.ok) toast.error(result.error)
    })

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BellRingIcon className="size-4" aria-hidden />
          Guest notifications
        </CardTitle>
        <CardDescription>
          Messages on guests&apos; phones when they turn on notifications from their loyalty card. Offers and reminders
          go only to guests who said yes to them, at most 2 a week, never between 10 pm and 8 am.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="divide-y">
          {optimistic.map((m) => (
            <li key={m.ruleKey} className="space-y-3 py-4 first:pt-0 last:pb-0">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-medium">
                    {m.name}
                    {m.engagement ? (
                      <span className="ms-2 rounded-full bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">
                        Reminder
                      </span>
                    ) : null}
                  </p>
                  <p className="text-sm text-muted-foreground">{m.when}</p>
                </div>
                <Switch
                  aria-label={`${m.name}: ${m.enabled ? "on" : "off"}`}
                  checked={m.enabled}
                  disabled={pending}
                  onCheckedChange={(v) => toggle(m.ruleKey, v)}
                />
              </div>
              <div
                aria-label="Preview"
                className={`flex gap-3 rounded-2xl border bg-background p-3 ${m.enabled ? "" : "opacity-50"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- tiny static icon, same as the notification */}
                <img src="/icons/icon-192.png" alt="" width={32} height={32} className="size-8 shrink-0 rounded-lg" />
                <div className="min-w-0 text-sm">
                  <p className="font-semibold break-words">{m.preview.title}</p>
                  <p className="break-words text-muted-foreground">{m.preview.body}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
