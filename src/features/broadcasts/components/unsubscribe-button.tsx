"use client"

import { useState, useTransition } from "react"
import { CheckIcon, Loader2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { unsubscribeAction } from "../actions"

export function UnsubscribeButton({ token, restaurantName, how }: { token: string; restaurantName: string; how: string }) {
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  if (done) {
    return (
      <p role="status" className="flex gap-2 rounded-xl bg-brand-lime p-3 text-sm font-medium text-brand-black">
        <CheckIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>
          Done. {restaurantName} won&apos;t send you offers {how} any more.
        </span>
      </p>
    )
  }
  return (
    <div className="space-y-2">
      <Button
        className="h-12 w-full"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await unsubscribeAction({ token })
            if (result.ok) setDone(true)
            else setError(result.error)
          })
        }
      >
        {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
        Stop offers
      </Button>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}