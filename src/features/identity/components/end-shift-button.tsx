"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { Loader2Icon, LogOutIcon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { endShiftAction } from "../actions"

export function EndShiftButton() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  return (
    <Button
      type="button"
      variant="outline"
      className="h-11 shrink-0 bg-white"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await endShiftAction()
          if (result.ok) toast.success(result.message ?? "Shift ended.")
          else toast.error(result.error)
          router.refresh()
        })
      }
    >
      {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : <LogOutIcon aria-hidden />}
      End shift
    </Button>
  )
}
