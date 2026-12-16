"use client"

import { useState, useSyncExternalStore, useTransition } from "react"
import { BellIcon, BellOffIcon, Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { isStandalone, keyBytes, platformOf, registration } from "@/features/notifications/push-client"
import { disableCounterAlertsAction, enableCounterAlertsAction } from "../actions"

type Support = "checking" | "ok" | "ios-install" | "unsupported" | "blocked"

const noSubscribe = () => () => {}

function detectSupport(): Support {
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    return platformOf() === "ios" && !isStandalone() ? "ios-install" : "unsupported"
  }
  return Notification.permission === "denied" ? "blocked" : "ok"
}

/**
 * New-order alerts on this counter device (V2, M8): a web push to every registered device of the
 * branch when a guest places an order, so staff hear about it with the screen off.
 */
export function CounterAlerts({ publicKey, enabled }: { publicKey: string; enabled: boolean }) {
  const detected = useSyncExternalStore(noSubscribe, detectSupport, () => "checking" as const)
  // Set once the browser refuses permission after a tap.
  const [refused, setRefused] = useState(false)
  const support: Support = refused ? "blocked" : detected
  const [on, setOn] = useState(enabled)
  const [pending, startTransition] = useTransition()

  function enable() {
    startTransition(async () => {
      try {
        if ((await Notification.requestPermission()) !== "granted") {
          setRefused(true)
          return
        }
        const reg = await registration()
        const sub =
          (await reg.pushManager.getSubscription()) ??
          (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) }))
        const json = sub.toJSON()
        const result = await enableCounterAlertsAction({ endpoint: sub.endpoint, keys: json.keys, platform: platformOf() })
        if (!result.ok) {
          toast.error(result.error)
          return
        }
        setOn(true)
        toast.success(result.message ?? "Alerts are on.")
      } catch {
        toast.error("This browser couldn't turn on alerts.")
      }
    })
  }

  function disable() {
    startTransition(async () => {
      const result = await disableCounterAlertsAction()
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      setOn(false)
      toast.success(result.message ?? "Alerts are off.")
    })
  }

  if (support === "checking") return null
  if (support !== "ok") {
    const text =
      support === "ios-install"
        ? "For alerts on an iPhone or iPad, add Mooko to the Home Screen (Share → Add to Home Screen) and open it from there."
        : support === "blocked"
          ? "Notifications are blocked for this site. Allow them in the browser settings to get new order alerts."
          : "This browser can't show order alerts. Keep this page open: it checks for new orders every few seconds."
    return <p className="text-sm text-muted-foreground">{text}</p>
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-white p-4">
      <p className="min-w-0 flex-1 text-sm">
        <span className="block font-semibold">New order alerts</span>
        <span className="text-muted-foreground">
          {on ? "This device gets a notification for every new order." : "Get a notification for new orders, even with the screen off."}
        </span>
      </p>
      <Button variant={on ? "outline" : "default"} className={on ? "h-11 bg-white" : "h-11"} disabled={pending} onClick={on ? disable : enable}>
        {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : on ? <BellOffIcon aria-hidden /> : <BellIcon aria-hidden />}
        {on ? "Turn off" : "Turn on"}
      </Button>
    </div>
  )
}
