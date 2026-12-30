"use client"

import { useTransition } from "react"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { joinLoyaltyAction } from "../actions"

/** Opt-in: joining creates the guest's profile (one cookie) only when they tap. */
export function JoinCardButton({ slug }: { slug: string }) {
  const [pending, startTransition] = useTransition()
  return (
    <button
      type="button"
      className="pressable inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-lime px-6 font-semibold text-brand-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-lime disabled:opacity-60"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await joinLoyaltyAction({ slug })
          if (!result.ok) toast.error(result.error)
          else toast.success(result.message ?? "You're in.")
        })
      }
    >
      {pending ? <Loader2Icon className="size-5 animate-spin" aria-hidden /> : null}
      Get my card
    </button>
  )
}
