"use client"

import Link from "next/link"
import { useOptimistic, useTransition } from "react"
import { ArrowUpRightIcon, EyeOffIcon, GlobeIcon, Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { CopyIconButton } from "@/components/dashboard/copy-icon-button"
import { Switch } from "@/components/ui/switch"
import { appUrl } from "@/config/env"
import { setRestaurantPublished } from "../actions"

/**
 * Publish switch (saves at once) and, when the page is live and the Live preview isn't on screen
 * (below xl), "View public page" + copy link in the same card. Sits under the profile page title.
 */
export function PublishCard({
  restaurantId,
  slug,
  published,
  canPublishNow,
}: {
  restaurantId: string
  slug: string
  published: boolean
  /** Approved restaurants go live as soon as they are published. */
  canPublishNow: boolean
}) {
  const [pending, startTransition] = useTransition()
  const [on, setOn] = useOptimistic(published)
  const live = on && canPublishNow && published

  function toggle(next: boolean) {
    startTransition(async () => {
      setOn(next)
      const res = await setRestaurantPublished({ restaurantId, published: next })
      if (res.ok) toast.success(res.message)
      else toast.error(res.error)
    })
  }

  return (
    <div
      className={cn(
        "rise mb-6 overflow-hidden rounded-2xl ring-1 transition-colors [--i:1]",
        on ? "bg-brand-lime/35 ring-brand-lime-strong/40" : "bg-white ring-black/[0.06]",
      )}
    >
      <label className="flex cursor-pointer items-center gap-4 px-4 py-4 sm:px-6">
        <span
          aria-hidden
          className={cn(
            "grid size-11 shrink-0 place-items-center rounded-xl",
            on ? "bg-brand-black text-brand-lime" : "bg-muted text-muted-foreground",
          )}
        >
          {on ? <GlobeIcon className="size-5" /> : <EyeOffIcon className="size-5" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 font-semibold">
            Publish profile
            {pending ? <Loader2Icon className="size-4 animate-spin text-muted-foreground" aria-hidden /> : null}
          </span>
          <span className="block text-sm text-muted-foreground">
            {!canPublishNow
              ? "Your page goes live once Mooko approves your restaurant."
              : on
                ? "Anyone with your QR code or link can see your page."
                : "Hidden: guests can't see your page."}
          </span>
        </span>
        <Switch checked={on} onCheckedChange={toggle} disabled={pending} aria-label="Publish profile" />
      </label>
      {/* From xl the Live preview beside the form has the link (QR, Copy link, Preview): shown once. */}
      {live ? (
        <div className="flex items-stretch border-t border-brand-lime-strong/30 bg-white/60 xl:hidden">
          <Link
            href={`/b/${slug}`}
            target="_blank"
            rel="noopener"
            className="pressable flex min-h-12 flex-1 items-center gap-2 px-4 text-sm font-semibold hover:bg-white sm:px-6"
          >
            <span aria-hidden className="size-2 rounded-full bg-brand-lime-strong" />
            View public page
            <ArrowUpRightIcon className="size-4" aria-hidden />
            <span className="sr-only"> (opens in a new tab)</span>
          </Link>
          <span aria-hidden className="my-3 w-px bg-brand-lime-strong/30" />
          <CopyIconButton value={`${appUrl}/b/${slug}`} label="Copy page link" className="w-12 hover:bg-white" />
        </div>
      ) : null}
    </div>
  )
}