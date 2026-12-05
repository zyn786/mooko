"use client"

import { useState, useTransition, type ReactNode } from "react"
import { EyeIcon, Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { describedBy, FormField } from "@/components/form-field"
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
import { Textarea } from "@/components/ui/textarea"
import { saveCategory } from "../actions"
import type { MenuCategory } from "../queries"
import { OptionRow } from "./item-dialog"

const NAME_MAX = 60
const DESCRIPTION_MAX = 300
const SUGGESTIONS = ["Starters", "Mains", "BBQ", "Desserts", "Hot drinks", "Cold drinks", "Breakfast"]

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
  const [name, setName] = useState(category?.name ?? "")
  const [description, setDescription] = useState(category?.description ?? "")
  const [visible, setVisible] = useState(category?.isVisible ?? true)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, startTransition] = useTransition()
  const request = useRequestId()

  function onSubmit() {
    startTransition(async () => {
      const result = await saveCategory({
        restaurantId,
        requestId: request.current(),
        categoryId: category?.id,
        name,
        description,
        isVisible: visible,
      })
      if (result.ok) {
        request.next()
        toast.success(result.message ?? "Saved.")
        setErrors({})
        setOpen(false)
        if (!category) {
          setName("")
          setDescription("")
          setVisible(true)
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
      <DialogContent className="max-h-[92dvh] gap-0 overflow-y-auto p-0 sm:max-w-lg">
        <DialogHeader className="border-b px-5 pt-5 pb-4 sm:px-6">
          <DialogTitle className="font-heading text-xl">{category ? "Edit category" : "Add category"}</DialogTitle>
          <DialogDescription>Categories group your menu, like sections in a printed menu.</DialogDescription>
        </DialogHeader>
        <form action={onSubmit} noValidate>
          <div className="space-y-5 px-5 py-5 sm:px-6">
            <FormField id="category-name" label="Name" error={errors.name}>
              <Input
                id="category-name"
                name="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Hot drinks"
                required
                className="h-11"
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={describedBy("category-name", errors.name) ?? "category-name-count"}
              />
              <p
                id="category-name-count"
                className={cn(
                  "text-right text-xs tabular-nums",
                  name.length > NAME_MAX ? "text-destructive" : "text-muted-foreground",
                )}
              >
                {name.length}/{NAME_MAX}
              </p>
            </FormField>

            {category ? null : (
              <div>
                <p className="mb-2 text-xs font-medium text-muted-foreground">Quick pick</p>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setName(s)}
                      aria-pressed={name === s}
                      className={cn(
                        "pressable relative hit-target inline-flex h-8 items-center rounded-full border px-3 text-xs font-medium transition-colors",
                        name === s ? "border-brand-black bg-brand-black text-white" : "bg-white hover:bg-muted",
                      )}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <FormField id="category-description" label="Description (optional)" error={errors.description}>
              <Textarea
                id="category-description"
                name="description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Shown under the category name, e.g. “Served 8 am – 12 pm”."
                aria-describedby="category-description-count"
              />
              <p
                id="category-description-count"
                className={cn(
                  "text-right text-xs tabular-nums",
                  description.length > DESCRIPTION_MAX ? "text-destructive" : "text-muted-foreground",
                )}
              >
                {description.length}/{DESCRIPTION_MAX}
              </p>
            </FormField>

            <OptionRow
              icon={<EyeIcon className="size-4" />}
              title="Show on public menu"
              body="Turn off to hide this category and all its items from guests."
              checked={visible}
              onChange={setVisible}
            />
          </div>

          <DialogFooter className="sticky bottom-0 flex-row gap-2 border-t bg-background/95 px-5 py-4 backdrop-blur sm:px-6 [&>*]:flex-1 sm:[&>*]:flex-none">
            <DialogClose asChild>
              <Button type="button" variant="outline" className="h-11 w-full bg-white sm:w-auto">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" className="h-11 w-full sm:w-auto" disabled={pending}>
              {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              {category ? "Save category" : "Add category"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
