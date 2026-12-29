"use client"

import { useState, useTransition } from "react"
import { RotateCcwIcon } from "lucide-react"
import { toast } from "sonner"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { Button } from "@/components/ui/button"
import { replayEventDelivery } from "../actions"

export function ReplayButton({ id, label }: { id: string; label: string }) {
  const [pending, startTransition] = useTransition()
  const [confirming, setConfirming] = useState(false)
  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="h-11 bg-white"
        disabled={pending}
        aria-label={label}
        onClick={() => setConfirming(true)}
      >
        <RotateCcwIcon aria-hidden />
        {pending ? "Queuing…" : "Replay"}
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Replay this delivery?"
        description="It is queued again and runs on the next tick. Fix the cause first: a replay of an email or push sends it now, even if it is late."
        confirmLabel="Replay"
        onConfirm={() =>
          startTransition(async () => {
            const r = await replayEventDelivery({ id })
            if (r.ok) toast.success(r.message ?? "Queued.")
            else toast.error(r.error)
          })
        }
      />
    </>
  )
}
