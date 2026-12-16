"use client"

import { useTransition } from "react"
import { Loader2Icon, ShieldCheckIcon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { confirmIdentityAction } from "../actions"

/**
 * Shown instead of a sensitive form when the last sign-in is older than 15 minutes. Emails a
 * fresh code (the normal sign-in flow) and comes back to `next`.
 */
export function RecentAuthNotice({ next, what }: { next: string; what: string }) {
  const [pending, startTransition] = useTransition()

  function confirm() {
    startTransition(async () => {
      // Success redirects to the code screen; only failures come back.
      const result = await confirmIdentityAction({ next })
      if (!result.ok) toast.error(result.error)
    })
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-lime text-brand-black">
          <ShieldCheckIcon className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="font-semibold">Confirm it&apos;s you to {what}</p>
          <p className="text-sm text-muted-foreground">We&apos;ll email you a sign-in code. You come straight back here.</p>
        </div>
      </div>
      <Button type="button" variant="outline" className="h-12 shrink-0 bg-white sm:h-11" onClick={confirm} disabled={pending}>
        {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
        Email me a code
      </Button>
    </div>
  )
}
