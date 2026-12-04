"use client"

import { useTransition } from "react"
import { CheckIcon, RotateCcwIcon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { setContactStatus } from "../actions"

export function ContactStatusButton({ id, status }: { id: string; status: "new" | "handled" }) {
  const [pending, startTransition] = useTransition()
  const next = status === "new" ? "handled" : "new"
  return (
    <Button
      type="button"
      variant={status === "new" ? "default" : "ghost"}
      className="min-h-11"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const r = await setContactStatus({ id, status: next })
          if (r.ok) toast.success(r.message ?? "Saved.")
          else toast.error(r.error)
        })
      }
    >
      {status === "new" ? <CheckIcon aria-hidden /> : <RotateCcwIcon aria-hidden />}
      {status === "new" ? "Mark handled" : "Move to new"}
    </Button>
  )
}
