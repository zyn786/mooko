"use client"

import { useTransition } from "react"
import { CheckCheckIcon, Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { markAllFeedbackReviewed } from "../actions"

/** Owners/managers: move every new message to Reviewed in one go. Shown only when there is something new. */
export function MarkAllReviewed({ restaurantId, count }: { restaurantId: string; count: number }) {
  const [pending, startTransition] = useTransition()

  return (
    <Button
      variant="outline"
      className="h-11 bg-white"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await markAllFeedbackReviewed({ restaurantId })
          if (result.ok) toast.success(result.message ?? "Saved.")
          else toast.error(result.error)
        })
      }
    >
      {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : <CheckCheckIcon aria-hidden />}
      Mark all read
      <span className="sr-only"> ({count} new)</span>
    </Button>
  )
}
