"use client"

import Link from "next/link"
import { useTransition } from "react"
import { MailIcon } from "lucide-react"
import { toast } from "sonner"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { setEmailOffersAction } from "../actions"

/**
 * Offers by email from one restaurant (V2, M9). Off until the guest turns it on; every email has
 * a one-tap unsubscribe link. Needs an email address on the guest's profile.
 */
export function EmailOffers({
  restaurantId,
  restaurantName,
  hasEmail,
  on,
}: {
  restaurantId: string
  restaurantName: string
  hasEmail: boolean
  on: boolean
}) {
  const [pending, startTransition] = useTransition()
  const set = (granted: boolean) =>
    startTransition(async () => {
      const result = await setEmailOffersAction({ restaurantId, granted })
      if (result.ok) toast.success(result.message ?? "Saved.")
      else toast.error(result.error)
    })

  return (
    <section aria-labelledby="email-offers" className="space-y-3 rounded-2xl border bg-white p-5">
      <h2 id="email-offers" className="font-heading text-lg font-semibold tracking-tight">
        Offers by email
      </h2>
      {hasEmail ? (
        <div className="flex items-center justify-between gap-4 rounded-xl bg-muted p-3 sm:p-4">
          <Label htmlFor="email-offers-switch" className="block min-w-0 flex-1 text-sm leading-snug font-normal">
            <span className="block font-medium break-words">Offers and news from {restaurantName}</span>
            <span className="mt-0.5 block text-xs text-muted-foreground">At most 2 emails a week. Unsubscribe with one tap.</span>
          </Label>
          <Switch id="email-offers-switch" checked={on} disabled={pending} onCheckedChange={set} />
        </div>
      ) : (
        <p className="flex gap-2 text-sm text-muted-foreground">
          <MailIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            To get offers from {restaurantName} by email,{" "}
            <Link href="/me?tab=account#me-email" className="font-medium text-foreground underline underline-offset-4">
              add your email address
            </Link>{" "}
            to your profile.
          </span>
        </p>
      )}
    </section>
  )
}
