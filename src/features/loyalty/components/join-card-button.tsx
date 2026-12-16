"use client"

import { useTransition } from "react"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { joinLoyaltyAction } from "../actions"

/** Opt-in: joining creates the guest's profile (one cookie) only when they tap. */
export function JoinCardButton({ slug }: { slug: string }) {
  const [pending, startTransition] = useTransition()
  return (
    <Button
      className="h-12 w-full"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await joinLoyaltyAction({ slug })
          if (!result.ok) toast.error(result.error)
          else toast.success(result.message ?? "You're in.")
        })
      }
    >
      {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
      Get my card
    </Button>
  )
}
