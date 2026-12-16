"use client"

import Link from "next/link"
import { useTransition } from "react"
import { Loader2Icon, UserRoundIcon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { createCustomerProfileAction } from "../actions"

/** Opt-in: nothing is stored and no cookie is set until the guest taps the button. */
export function CreateProfileCard() {
  const [pending, startTransition] = useTransition()

  return (
    <section className="space-y-4 rounded-2xl border bg-white p-6">
      <span className="grid size-12 place-items-center rounded-xl bg-brand-lime text-brand-black">
        <UserRoundIcon className="size-6" aria-hidden />
      </span>
      <div className="space-y-2">
        <h1 className="font-heading text-2xl font-bold tracking-tight">Your Mooko profile</h1>
        <p className="text-sm text-muted-foreground">
          Keep your name, WhatsApp number and birthday in one place for the restaurants you visit on Mooko. It&apos;s
          optional, and you can delete it at any time.
        </p>
        <p className="text-sm text-muted-foreground">
          Creating it saves one cookie on this browser so we recognise you next time. No ads, no tracking.{" "}
          <Link href="/privacy#customer-profiles" className="font-medium text-foreground underline underline-offset-4">
            How we use your data
          </Link>
        </p>
      </div>
      <Button
        className="h-12 w-full sm:w-auto"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await createCustomerProfileAction()
            if (!result.ok) toast.error(result.error)
          })
        }
      >
        {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
        Create my profile
      </Button>
    </section>
  )
}
