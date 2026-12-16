"use client"

import { useTransition } from "react"
import { RotateCcwIcon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { replayEventDelivery } from "../actions"

export function ReplayButton({ id, label }: { id: string; label: string }) {
  const [pending, startTransition] = useTransition()
  return (
    <Button
      type="button"
      variant="outline"
      className="h-11 bg-white"
      disabled={pending}
      aria-label={label}
      onClick={() =>
        startTransition(async () => {
          const r = await replayEventDelivery({ id })
          if (r.ok) toast.success(r.message ?? "Queued.")
          else toast.error(r.error)
        })
      }
    >
      <RotateCcwIcon aria-hidden />
      {pending ? "Queuing…" : "Replay"}
    </Button>
  )
}
