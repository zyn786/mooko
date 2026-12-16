"use client"

import { useState, useTransition } from "react"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { cancelBroadcastAction } from "../actions"

export function CancelBroadcastButton({ id, title }: { id: string; title: string }) {
  const [open, setOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const cancel = () =>
    startTransition(async () => {
      const result = await cancelBroadcastAction({ id })
      setOpen(false)
      if (result.ok) toast.success(result.message ?? "Cancelled.")
      else toast.error(result.error)
    })
  return (
    <>
      <Button variant="outline" className="h-11 w-full" onClick={() => setOpen(true)}>
        Cancel broadcast
      </Button>
      <AlertDialog open={open} onOpenChange={(o) => !pending && setOpen(o)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel &ldquo;{title}&rdquo;?</AlertDialogTitle>
            <AlertDialogDescription>It won&apos;t go out, and it no longer counts toward your monthly broadcasts.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Keep it</AlertDialogCancel>
            <AlertDialogAction
              disabled={pending}
              onClick={(e) => {
                e.preventDefault()
                cancel()
              }}
            >
              {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              Cancel broadcast
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}