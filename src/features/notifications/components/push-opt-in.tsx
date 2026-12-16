"use client"

import { useEffect, useState, useTransition } from "react"
import { BellIcon, BellOffIcon, Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { disablePushAction, enablePushAction, setOffersConsentAction } from "../actions"
import { isStandalone, keyBytes, platformOf, registration } from "../push-client"

type Support = "checking" | "ok" | "ios-install" | "unsupported" | "blocked"

/**
 * Web push opt-in on a guest's card (V2, M6). Stamps and rewards need only the browser's
 * permission; offers and reminders from this restaurant are a separate, unticked choice.
 * iPhone: push works only from the Home Screen app (iOS 16.4+), so we say how to add it.
 */
export function PushOptIn({
  restaurantId,
  restaurantName,
  publicKey,
  hasDevice,
  offers,
}: {
  restaurantId: string
  restaurantName: string
  publicKey: string
  hasDevice: boolean
  offers: boolean
}) {
  const [support, setSupport] = useState<Support>("checking")
  const [endpoint, setEndpoint] = useState<string | null>(null)
  const [wantOffers, setWantOffers] = useState(false)
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    let cancelled = false
    const check = async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        return platformOf() === "ios" && !isStandalone() ? "ios-install" : "unsupported"
      }
      if (Notification.permission === "denied") return "blocked"
      const sub = await (await navigator.serviceWorker.getRegistration("/"))?.pushManager.getSubscription()
      if (sub && Notification.permission === "granted") {
        if (!cancelled) setEndpoint(sub.endpoint)
        // The server forgot this browser (expired or removed elsewhere): save it again.
        if (!hasDevice) {
          const json = sub.toJSON()
          void enablePushAction({ restaurantId, endpoint: sub.endpoint, keys: json.keys, platform: platformOf(), offers: false })
        }
      }
      return "ok"
    }
    check()
      .then((s) => !cancelled && setSupport(s as Support))
      .catch(() => !cancelled && setSupport("unsupported"))
    return () => {
      cancelled = true
    }
  }, [hasDevice, restaurantId])

  const turnOn = () =>
    startTransition(async () => {
      try {
        const permission = await Notification.requestPermission()
        if (permission !== "granted") {
          if (permission === "denied") setSupport("blocked")
          return
        }
        const reg = await registration()
        const sub =
          (await reg.pushManager.getSubscription()) ??
          (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) }))
        const json = sub.toJSON()
        const result = await enablePushAction({
          restaurantId,
          endpoint: sub.endpoint,
          keys: json.keys,
          platform: platformOf(),
          offers: wantOffers,
        })
        if (!result.ok) {
          toast.error(result.error)
          return
        }
        setEndpoint(sub.endpoint)
        toast.success(result.message ?? "Notifications are on.")
      } catch {
        toast.error("This browser couldn't turn on notifications.")
      }
    })

  const turnOff = () =>
    startTransition(async () => {
      if (!endpoint) return
      const result = await disablePushAction({ endpoint })
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      try {
        await (await navigator.serviceWorker.getRegistration("/"))?.pushManager.getSubscription().then((s) => s?.unsubscribe())
      } catch {
        // The server no longer sends to it either way.
      }
      setEndpoint(null)
      toast.success(result.message ?? "Notifications are off.")
    })

  const setOffers = (granted: boolean) =>
    startTransition(async () => {
      const result = await setOffersConsentAction({ restaurantId, granted })
      if (!result.ok) toast.error(result.error)
    })

  if (support === "checking") return null

  return (
    <section aria-labelledby="push" className="space-y-3 rounded-2xl border bg-white p-5">
      <h2 id="push" className="font-heading text-lg font-semibold tracking-tight">
        Notifications
      </h2>
      {support === "ios-install" ? (
        <p className="text-sm text-muted-foreground">
          To get a message when you earn a stamp, add Mooko to your Home Screen: tap Share, then Add to Home Screen, and open
          your card from there.
        </p>
      ) : support === "unsupported" ? (
        <p className="text-sm text-muted-foreground">This browser can&apos;t show notifications.</p>
      ) : support === "blocked" ? (
        <p className="flex gap-2 text-sm text-muted-foreground">
          <BellOffIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>Notifications are blocked for this site. You can allow them in your browser settings.</span>
        </p>
      ) : endpoint ? (
        <>
          <p className="flex gap-2 text-sm">
            <BellIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>On for this device. We tell you when you earn a stamp or a reward.</span>
          </p>
          <div className="flex items-center justify-between gap-4 rounded-xl bg-muted p-3">
            <Label htmlFor="offers" className="min-w-0 flex-1 text-sm leading-snug font-normal">
              Offers and reminders from {restaurantName}
              <span className="block text-xs text-muted-foreground">At most 2 a week, never at night.</span>
            </Label>
            <Switch id="offers" checked={offers} disabled={pending} onCheckedChange={setOffers} />
          </div>
          <Button variant="outline" className="h-11 w-full" disabled={pending} onClick={turnOff}>
            Turn off on this device
          </Button>
        </>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">Get a message when you earn a stamp or a reward is ready.</p>
          <div className="flex items-start gap-3">
            <Checkbox
              id="want-offers"
              className="mt-0.5"
              checked={wantOffers}
              onCheckedChange={(v) => setWantOffers(v === true)}
            />
            <Label htmlFor="want-offers" className="text-sm leading-snug font-normal">
              Also send offers and reminders from {restaurantName} (at most 2 a week)
            </Label>
          </div>
          <Button className="h-12 w-full" disabled={pending} onClick={turnOn}>
            {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : <BellIcon aria-hidden />}
            Turn on notifications
          </Button>
        </>
      )}
    </section>
  )
}
