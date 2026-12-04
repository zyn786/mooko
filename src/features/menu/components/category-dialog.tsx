"use client"

import { useState, useTransition, type ReactNode } from "react"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { notifyPreviewSaved } from "@/components/dashboard/preview-events"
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
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { saveCategory } from "../actions"
import type { MenuCategory } from "../queries"

export function CategoryDialog({
  restaurantId,
  category,
  trigger,
}: {
  restaurantId: string
  category?: MenuCategory
  trigger: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [visible, setVisible] = useState(category?.isVisible ?? true)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, startTransition] = useTransition()
  const request = useRequestId()

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await saveCategory({
        restaurantId,
        requestId: request.current(),
        categoryId: category?.id,
        name: String(formData.get("name") ?? ""),
        description: String(formData.get("description") ?? ""),
        isVisible: visible,
      })
      if (result.ok) {
        request.next()
        toast.success(result.message ?? "Saved.")
        notifyPreviewSaved()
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
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{category ? "Edit category" : "Add category"}</DialogTitle>
          <DialogDescription>For example: Hot drinks, Breakfast, Desserts.</DialogDescription>
        </DialogHeader>
        <form action={onSubmit} className="space-y-4" noValidate>
          <FormField id="category-name" label="Name" error={errors.name}>
            <Input
              id="category-name"
              name="name"
              defaultValue={category?.name}
              required
              className="h-11"
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={describedBy("category-name", errors.name)}
            />
          </FormField>
          <FormField id="category-description" label="Description (optional)" error={errors.description}>
            <Textarea id="category-description" name="description" rows={2} defaultValue={category?.description ?? ""} />
          </FormField>
          <label className="flex items-center justify-between gap-3 text-sm">
            <span>Show on public menu</span>
            <Switch checked={visible} onCheckedChange={setVisible} aria-label="Show on public menu" />
          </label>
          <DialogFooter>
            <Button type="submit" className="min-h-11 w-full sm:w-auto" disabled={pending}>
              {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              {category ? "Save category" : "Add category"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
