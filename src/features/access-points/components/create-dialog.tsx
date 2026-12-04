"use client"

import { useState, useTransition } from "react"
import { Loader2Icon, PlusIcon } from "lucide-react"
import { toast } from "sonner"
import { describedBy, FormField } from "@/components/form-field"
import { useRequestId } from "@/lib/use-request-id"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { createAccessPoint } from "../actions"

export function CreateAccessPointDialog({
  restaurantId,
  defaultLabel = "Main QR",
  triggerLabel = "New QR / NFC",
  trigger,
}: {
  restaurantId: string
  defaultLabel?: string
  triggerLabel?: string
  /** Custom trigger element (rendered with asChild); defaults to a primary button. */
  trigger?: React.ReactElement
}) {
  const [open, setOpen] = useState(false)
  const [kind, setKind] = useState<"qr" | "nfc">("qr")
  const [destination, setDestination] = useState<"profile" | "menu">("profile")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, startTransition] = useTransition()
  const request = useRequestId()

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await createAccessPoint({
        restaurantId,
        requestId: request.current(),
        label: String(formData.get("label") ?? ""),
        kind,
        destination,
      })
      if (result.ok) {
        request.next()
        toast.success(result.message ?? "Created.")
        setErrors({})
        setOpen(false)
      } else {
        setErrors(result.fieldErrors ?? {})
        toast.error(result.error)
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button className="min-h-11">
            <PlusIcon aria-hidden /> {triggerLabel}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New QR code or NFC tag</DialogTitle>
          <DialogDescription>Make one per table stand, counter or tag to see where guests scan from.</DialogDescription>
        </DialogHeader>
        <form action={onSubmit} className="space-y-4" noValidate>
          <FormField id="ap-label" label="Name" error={errors.label}>
            <Input
              id="ap-label"
              name="label"
              defaultValue={defaultLabel}
              required
              className="h-11"
              aria-invalid={errors.label ? true : undefined}
              aria-describedby={describedBy("ap-label", errors.label)}
            />
          </FormField>
          <FormField id="ap-kind" label="Type">
            <Select value={kind} onValueChange={(v) => setKind(v as "qr" | "nfc")}>
              <SelectTrigger id="ap-kind" className="h-11 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="qr">QR code (print)</SelectItem>
                <SelectItem value="nfc">NFC tag (tap)</SelectItem>
              </SelectContent>
            </Select>
          </FormField>
          <FormField id="ap-destination" label="Opens">
            <Select value={destination} onValueChange={(v) => setDestination(v as "profile" | "menu")}>
              <SelectTrigger id="ap-destination" className="h-11 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="profile">Restaurant page</SelectItem>
                <SelectItem value="menu">Menu directly</SelectItem>
              </SelectContent>
            </Select>
          </FormField>
          <DialogFooter>
            <Button type="submit" className="min-h-11 w-full sm:w-auto" disabled={pending}>
              {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              Create
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
