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
  DialogCancel,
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
const DESCRIPTION_HINT = "Shown under the category name on your menu."

/** Characters used, shown only from 80% of the limit (the field stops at the limit). */
function Counter({ value, max }: { value: number; max: number }) {
  if (value < max * 0.8) return null
  return (
    <p aria-live="polite" className="text-right text-xs text-muted-foreground tabular-nums">
      {value}/{max}
    </p>
  )
}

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
  const dirty =
    name !== (category?.name ?? "") ||
    description !== (category?.description ?? "") ||
    visible !== (category?.isVisible ?? true)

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
      {/* Sections pad themselves; the footer carries the bottom safe area on phones. */}
      <DialogContent dirty={dirty} className="gap-0 p-0 sm:max-h-[92dvh] sm:max-w-lg sm:p-0">
        <DialogHeader className="border-b px-5 pt-6 pb-4 sm:px-6 sm:pt-5 sm:pr-14">
          <DialogTitle className="sm:font-heading sm:text-xl">{category ? "Edit category" : "Add category"}</DialogTitle>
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
                maxLength={NAME_MAX}
                required
                className="h-12 sm:h-11"
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={describedBy("category-name", errors.name)}
              />
              <Counter value={name.length} max={NAME_MAX} />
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

            <FormField
              id="category-description"
              label="Description (optional)"
              hint={DESCRIPTION_HINT}
              error={errors.description}
            >
              <Textarea
                id="category-description"
                name="description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Served 8 am – 12 pm"
                maxLength={DESCRIPTION_MAX}
                aria-invalid={errors.description ? true : undefined}
                aria-describedby={describedBy("category-description", errors.description, DESCRIPTION_HINT)}
              />
              <Counter value={description.length} max={DESCRIPTION_MAX} />
            </FormField>

            <OptionRow
              icon={<EyeIcon className="size-4" />}
              title="Show on menu"
              body="Off hides it and its items from guests."
              checked={visible}
              onChange={setVisible}
            />
          </div>

          <DialogFooter className="sticky bottom-0 border-t bg-background/95 px-5 py-4 backdrop-blur sm:px-6 max-sm:mx-0 max-sm:mb-0">
            {/* Phones: the page sheet's Cancel (top left) closes, so the bar holds only the primary. */}
            <DialogCancel variant="outline" className="h-11 bg-white max-sm:hidden">
              Cancel
            </DialogCancel>
            <Button type="submit" className="h-12 w-full sm:h-11 sm:w-auto" disabled={pending}>
              {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              {category ? "Save category" : "Add category"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
