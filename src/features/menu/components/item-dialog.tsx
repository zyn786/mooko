"use client"

import { useState, useTransition, type ReactNode } from "react"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { notifyPreviewSaved } from "@/components/dashboard/preview-events"
import { describedBy, FormField } from "@/components/form-field"
import { ImageUpload } from "@/components/image-upload"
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
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { minorToMajorInput } from "@/lib/money"
import { saveItem } from "../actions"
import type { MenuItem } from "../queries"

export function ItemDialog({
  restaurantId,
  categories,
  defaultCategoryId,
  item,
  currency,
  trigger,
}: {
  restaurantId: string
  categories: { id: string; name: string }[]
  defaultCategoryId: string
  item?: MenuItem
  currency: string
  trigger: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [categoryId, setCategoryId] = useState(item?.categoryId ?? defaultCategoryId)
  const [imageUrl, setImageUrl] = useState<string | null>(item?.imageUrl ?? null)
  const [isAvailable, setIsAvailable] = useState(item?.isAvailable ?? true)
  const [isVisible, setIsVisible] = useState(item?.isVisible ?? true)
  const [isFeatured, setIsFeatured] = useState(item?.isFeatured ?? false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, startTransition] = useTransition()
  const request = useRequestId()

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await saveItem({
        restaurantId,
        requestId: request.current(),
        itemId: item?.id,
        categoryId,
        name: String(formData.get("name") ?? ""),
        description: String(formData.get("description") ?? ""),
        price: String(formData.get("price") ?? ""),
        imageUrl: imageUrl ?? "",
        isAvailable,
        isVisible,
        isFeatured,
      })
      if (result.ok) {
        request.next()
        toast.success(result.message ?? "Saved.")
        notifyPreviewSaved()
        setErrors({})
        setOpen(false)
        if (!item) {
          setImageUrl(null)
          setIsAvailable(true)
          setIsVisible(true)
          setIsFeatured(false)
        }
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
          <DialogTitle>{item ? "Edit item" : "Add item"}</DialogTitle>
          <DialogDescription>Prices are shown in {currency}.</DialogDescription>
        </DialogHeader>
        <form action={onSubmit} className="space-y-4" noValidate>
          <ImageUpload restaurantId={restaurantId} kind="menu" label="Photo (optional)" value={imageUrl} onChange={setImageUrl} />
          <FormField id="item-name" label="Name" error={errors.name}>
            <Input
              id="item-name"
              name="name"
              defaultValue={item?.name}
              required
              className="h-11"
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={describedBy("item-name", errors.name)}
            />
          </FormField>
          <FormField id="item-price" label={`Price (${currency})`} error={errors.price}>
            <Input
              id="item-price"
              name="price"
              inputMode="decimal"
              placeholder="650"
              defaultValue={item ? minorToMajorInput(item.priceMinor) : ""}
              required
              className="h-11"
              aria-invalid={errors.price ? true : undefined}
              aria-describedby={describedBy("item-price", errors.price)}
            />
          </FormField>
          <FormField id="item-category" label="Category" error={errors.categoryId}>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger id="item-category" className="h-11 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField id="item-description" label="Description (optional)" error={errors.description}>
            <Textarea id="item-description" name="description" rows={3} defaultValue={item?.description ?? ""} />
          </FormField>
          <label className="flex items-center justify-between gap-3 text-sm">
            <span>
              <span className="block">Available</span>
              <span className="block text-xs text-muted-foreground">Unavailable items stay listed, marked as unavailable.</span>
            </span>
            <Switch checked={isAvailable} onCheckedChange={setIsAvailable} aria-label="Available" />
          </label>
          <label className="flex items-center justify-between gap-3 text-sm">
            <span>Show on public menu</span>
            <Switch checked={isVisible} onCheckedChange={setIsVisible} aria-label="Show on public menu" />
          </label>
          <label className="flex items-center justify-between gap-3 text-sm">
            <span>
              <span className="block">Featured</span>
              <span className="block text-xs text-muted-foreground">
                Highlighted on your restaurant page and at the top of the menu.
              </span>
            </span>
            <Switch checked={isFeatured} onCheckedChange={setIsFeatured} aria-label="Featured" />
          </label>
          <DialogFooter>
            <Button type="submit" className="min-h-11 w-full sm:w-auto" disabled={pending}>
              {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              {item ? "Save item" : "Add item"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
