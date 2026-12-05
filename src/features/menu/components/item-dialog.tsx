"use client"

import { useState, useTransition, type ReactNode } from "react"
import { CheckCircle2Icon, EyeIcon, ImageIcon, Loader2Icon, StarIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { describedBy, FormField } from "@/components/form-field"
import { ImageUpload } from "@/components/image-upload"
import { useRequestId } from "@/lib/use-request-id"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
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

const NAME_MAX = 80
const DESCRIPTION_MAX = 500

/** One labelled switch, shown as a tappable option card. */
export function OptionRow({
  icon,
  title,
  body,
  checked,
  onChange,
}: {
  icon: ReactNode
  title: string
  body: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition-colors",
        checked ? "border-brand-black/15 bg-brand-lime/15" : "bg-white hover:bg-muted/50",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "mt-0.5 grid size-8 shrink-0 place-items-center rounded-full",
          checked ? "bg-brand-black text-brand-lime" : "bg-muted text-muted-foreground",
        )}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{title}</span>
        <span className="mt-0.5 block text-xs text-muted-foreground">{body}</span>
      </span>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={title} className="mt-1" />
    </label>
  )
}

function Counter({ id, value, max }: { id: string; value: number; max: number }) {
  return (
    <p id={id} className={cn("text-right text-xs tabular-nums", value > max ? "text-destructive" : "text-muted-foreground")}>
      {value}/{max}
    </p>
  )
}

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
  const [name, setName] = useState(item?.name ?? "")
  const [price, setPrice] = useState(item ? minorToMajorInput(item.priceMinor) : "")
  const [description, setDescription] = useState(item?.description ?? "")
  const [isAvailable, setIsAvailable] = useState(item?.isAvailable ?? true)
  const [isVisible, setIsVisible] = useState(item?.isVisible ?? true)
  const [isFeatured, setIsFeatured] = useState(item?.isFeatured ?? false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, startTransition] = useTransition()
  const request = useRequestId()

  function onSubmit() {
    startTransition(async () => {
      const result = await saveItem({
        restaurantId,
        requestId: request.current(),
        itemId: item?.id,
        categoryId,
        name,
        description,
        price,
        imageUrl: imageUrl ?? "",
        isAvailable,
        isVisible,
        isFeatured,
      })
      if (result.ok) {
        request.next()
        toast.success(result.message ?? "Saved.")
        setErrors({})
        setOpen(false)
        if (!item) {
          setImageUrl(null)
          setName("")
          setPrice("")
          setDescription("")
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

  const categoryName = categories.find((c) => c.id === categoryId)?.name

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[92dvh] gap-0 overflow-y-auto p-0 sm:max-w-3xl">
        <DialogHeader className="border-b px-5 pt-5 pb-4 sm:px-6">
          <DialogTitle className="font-heading text-xl">{item ? "Edit item" : "Add item"}</DialogTitle>
          <DialogDescription>
            {categoryName ? `In ${categoryName}. ` : ""}Prices are shown in {currency}.
          </DialogDescription>
        </DialogHeader>

        <form action={onSubmit} noValidate>
          <div className="grid gap-6 px-5 py-5 sm:px-6 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] [&>*]:min-w-0">
            {/* Left: photo, then how guests will see the item. */}
            <div className="space-y-4">
              <ImageUpload
                restaurantId={restaurantId}
                kind="menu"
                label="Photo (optional)"
                value={imageUrl}
                onChange={setImageUrl}
              />
              <div aria-hidden className="rounded-2xl bg-muted/60 p-3">
                <p className="mb-2 text-[0.6875rem] font-semibold tracking-wide text-muted-foreground uppercase">
                  How guests see it
                </p>
                <div className={cn("flex gap-3 rounded-xl bg-white p-3 ring-1 ring-black/5", !isVisible && "opacity-50")}>
                  {imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- small preview of the uploaded photo
                    <img src={imageUrl} alt="" className="size-14 shrink-0 rounded-lg object-cover" />
                  ) : (
                    <span className="grid size-14 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                      <ImageIcon className="size-5" />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-2">
                      <span
                        className={cn("text-sm font-semibold break-words", !isAvailable && "text-muted-foreground line-through")}
                      >
                        {name || "Item name"}
                      </span>
                      <span className="shrink-0 text-sm font-semibold tabular-nums">
                        {currency} {price || "0"}
                      </span>
                    </span>
                    {description ? (
                      <span className="mt-0.5 line-clamp-2 text-xs break-words text-muted-foreground">{description}</span>
                    ) : null}
                    <span className="mt-1.5 flex flex-wrap gap-1">
                      {isFeatured ? (
                        <span className="rounded-full bg-brand-lime px-2 py-0.5 text-[0.625rem] font-bold">Featured</span>
                      ) : null}
                      {!isAvailable ? (
                        <span className="rounded-full bg-muted px-2 py-0.5 text-[0.625rem] font-bold">Unavailable</span>
                      ) : null}
                      {!isVisible ? (
                        <span className="rounded-full bg-muted px-2 py-0.5 text-[0.625rem] font-bold">Hidden from guests</span>
                      ) : null}
                    </span>
                  </span>
                </div>
              </div>
            </div>

            {/* Right: details and options. */}
            <div className="space-y-5">
              <section aria-label="Details" className="space-y-4">
                <FormField id="item-name" label="Name" error={errors.name}>
                  <Input
                    id="item-name"
                    name="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Chicken Karahi"
                    required
                    className="h-11"
                    aria-invalid={errors.name ? true : undefined}
                    aria-describedby={describedBy("item-name", errors.name) ?? "item-name-count"}
                  />
                  <Counter id="item-name-count" value={name.length} max={NAME_MAX} />
                </FormField>

                <div className="grid gap-4 sm:grid-cols-2 [&>*]:min-w-0">
                  <FormField id="item-price" label={`Price (${currency})`} error={errors.price}>
                    <div className="relative">
                      <span
                        aria-hidden
                        className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm font-medium text-muted-foreground"
                      >
                        {currency}
                      </span>
                      <Input
                        id="item-price"
                        name="price"
                        inputMode="decimal"
                        placeholder="650"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        required
                        className="h-11 pl-12 tabular-nums"
                        aria-invalid={errors.price ? true : undefined}
                        aria-describedby={describedBy("item-price", errors.price)}
                      />
                    </div>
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
                </div>

                <FormField id="item-description" label="Description (optional)" error={errors.description}>
                  <Textarea
                    id="item-description"
                    name="description"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="What's in it, portion size, spice level…"
                    className="min-h-24"
                    aria-describedby="item-description-count"
                  />
                  <Counter id="item-description-count" value={description.length} max={DESCRIPTION_MAX} />
                </FormField>
              </section>

              <section aria-labelledby="item-options" className="space-y-2">
                <h3 id="item-options" className="text-sm font-semibold">
                  Options
                </h3>
                <OptionRow
                  icon={<CheckCircle2Icon className="size-4" />}
                  title="Available"
                  body="Turn off when it runs out. Guests still see it, marked as unavailable."
                  checked={isAvailable}
                  onChange={setIsAvailable}
                />
                <OptionRow
                  icon={<EyeIcon className="size-4" />}
                  title="Show on public menu"
                  body="Turn off to hide it from guests completely, e.g. seasonal items."
                  checked={isVisible}
                  onChange={setIsVisible}
                />
                <OptionRow
                  icon={<StarIcon className="size-4" />}
                  title="Featured"
                  body="Highlighted on your restaurant page and at the top of the menu."
                  checked={isFeatured}
                  onChange={setIsFeatured}
                />
              </section>
            </div>
          </div>

          <DialogFooter className="sticky bottom-0 gap-2 border-t bg-background/95 px-5 py-4 backdrop-blur sm:px-6">
            <DialogClose asChild>
              <Button type="button" variant="outline" className="h-11 w-full bg-white sm:w-auto">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" className="h-11 w-full sm:w-auto" disabled={pending}>
              {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              {item ? "Save item" : "Add item"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
