"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { describedBy, FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { useRequestId } from "@/lib/use-request-id"
import { saveCategory } from "../../actions"
import type { MenuCategory } from "../../queries"
import { Counter } from "./item-form"

const NAME_MAX = 60
const DESCRIPTION_MAX = 300
const SUGGESTIONS = ["Starters", "Mains", "BBQ", "Desserts", "Hot drinks", "Cold drinks", "Breakfast"]

/** Create and edit form for a category (inline pane or sheet). */
export function CategoryForm({
  restaurantId,
  category,
  onSaved,
  onCancel,
  onDirtyChange,
}: {
  restaurantId: string
  category?: MenuCategory
  onSaved: (id: string, created: boolean) => void
  onCancel: () => void
  onDirtyChange: (dirty: boolean) => void
}) {
  const [name, setName] = useState(category?.name ?? "")
  const [description, setDescription] = useState(category?.description ?? "")
  const [visible, setVisible] = useState(category?.isVisible ?? true)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, startTransition] = useTransition()
  const request = useRequestId()
  const formRef = useRef<HTMLFormElement>(null)
  const dirty =
    name !== (category?.name ?? "") ||
    description !== (category?.description ?? "") ||
    visible !== (category?.isVisible ?? true)

  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange])

  function onSubmit() {
    startTransition(async () => {
      const result = await saveCategory({
        restaurantId,
        requestId: category ? undefined : request.current(),
        categoryId: category?.id,
        name,
        description,
        isVisible: visible,
      })
      if (result.ok) {
        request.next()
        setErrors({})
        onDirtyChange(false)
        toast.success(result.message ?? "Saved.")
        onSaved(result.data?.id ?? category?.id ?? "", !category)
      } else {
        setErrors(result.fieldErrors ?? {})
        toast.error(result.error)
        requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus())
      }
    })
  }

  return (
    <form ref={formRef} action={onSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 pt-1 pb-6 sm:px-5">
        <div>
          <FormField id="category-name" label="Name" error={errors.name}>
            <Input
              id="category-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Hot drinks"
              maxLength={NAME_MAX}
              dir="auto"
              autoComplete="off"
              required
              className="h-11"
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={describedBy("category-name", errors.name) ?? "category-name-count"}
            />
          </FormField>
          <Counter id="category-name-count" value={name.length} max={NAME_MAX} />
        </div>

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

        <div>
          <FormField id="category-description" label="Description (optional)" error={errors.description}>
            <Textarea
              id="category-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Shown under the category name, e.g. “Served 8 am – 12 pm”."
              dir="auto"
              aria-invalid={errors.description ? true : undefined}
              aria-describedby={describedBy("category-description", errors.description) ?? "category-description-count"}
            />
          </FormField>
          <Counter id="category-description-count" value={description.length} max={DESCRIPTION_MAX} />
        </div>

        <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border bg-white px-4 py-2.5">
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium">Show on public menu</span>
            <span className="block text-xs text-muted-foreground">Off hides this category and all its items from guests.</span>
          </span>
          <Switch checked={visible} onCheckedChange={setVisible} aria-label="Show on public menu" />
        </label>
      </div>

      <div className="safe-pb flex shrink-0 gap-2 border-t bg-background px-4 py-3 sm:px-5 [&>*]:flex-1">
        <Button type="button" variant="outline" className="h-11 bg-white" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" className="h-11" disabled={pending}>
          {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
          {category ? "Save category" : "Add category"}
        </Button>
      </div>
    </form>
  )
}
