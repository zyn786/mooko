"use client"

import { useRef, useState, useTransition, type ReactNode } from "react"
import { CameraIcon, FlameIcon, Loader2Icon, PlusIcon, TimerIcon, UtensilsIcon, XIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { describedBy, FormField } from "@/components/form-field"
import { useImageUpload } from "@/components/image-upload"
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

/** One labelled switch, shown as a tappable option card (used by the category editor). */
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

/** Compact switch row for a list: title + hint on the left, switch on the right. */
function SwitchRow({
  title,
  body,
  checked,
  onChange,
}: {
  title: string
  body: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center gap-3 px-4 py-2.5 hover:bg-muted/40">
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{title}</span>
        <span className="block text-xs text-muted-foreground">{body}</span>
      </span>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={title} />
    </label>
  )
}

/** Small divider heading inside the form (sentence case on phones, uppercase eyebrow on desktop). */
function Divider({ id, children }: { id: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 pt-1">
      <h3
        id={id}
        className="shrink-0 text-[0.8125rem] font-semibold text-muted-foreground lg:text-xs lg:tracking-wide lg:uppercase"
      >
        {children}
      </h3>
      <span aria-hidden className="h-px flex-1 bg-border" />
    </div>
  )
}

/** Characters used, shown only from 80% of the limit (the field stops at the limit). */
function Counter({ value, max }: { value: number; max: number }) {
  if (value < max * 0.8) return null
  return (
    <p aria-live="polite" className="text-right text-xs text-muted-foreground tabular-nums">
      {value}/{max}
    </p>
  )
}

const DESCRIPTION_HINT = "What's in it, how it's cooked, how spicy it is."

/** Input with a small icon or currency code inside on the left. */
function Adorned({ adornment, children }: { adornment: ReactNode; children: ReactNode }) {
  return (
    <div className="relative">
      <span
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 flex -translate-y-1/2 items-center text-xs font-medium text-muted-foreground [&_svg]:size-4"
      >
        {adornment}
      </span>
      {children}
    </div>
  )
}

/** Square photo tile: tap to upload or change; small X to remove. */
function PhotoTile({
  restaurantId,
  value,
  onChange,
}: {
  restaurantId: string
  value: string | null
  onChange: (url: string | null) => void
}) {
  const upload = useImageUpload({ restaurantId, kind: "menu", onChange, inputHidden: true })
  return (
    <div className="space-y-1">
      {upload.input}
      <div className="relative size-20 sm:size-28">
        <button
          type="button"
          onClick={upload.pick}
          disabled={upload.busy}
          aria-label={value ? "Change photo" : "Add photo (optional)"}
          className="pressable group relative grid size-full place-items-center overflow-hidden rounded-2xl border-2 border-dashed bg-muted/50 text-muted-foreground transition-colors hover:border-brand-black/30 hover:bg-muted"
        >
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element -- preview of the uploaded photo
            <img src={value} alt="" className="size-full object-cover" />
          ) : (
            <span className="flex flex-col items-center gap-1 text-xs font-medium">
              <CameraIcon className="size-5" aria-hidden />
              Add photo
            </span>
          )}
          {upload.busy ? (
            <span className="absolute inset-0 grid place-items-center bg-white/70">
              <Loader2Icon className="size-5 animate-spin" aria-hidden />
            </span>
          ) : null}
        </button>
        {value && !upload.busy ? (
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label="Remove photo"
            className="absolute -top-2 -right-2 grid size-7 place-items-center rounded-full bg-brand-black text-white shadow"
          >
            <XIcon className="size-3.5" aria-hidden />
          </button>
        ) : null}
      </div>
      {upload.error ? (
        <p role="alert" className="max-w-28 text-xs text-destructive">
          {upload.error}
        </p>
      ) : null}
    </div>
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
  const [servingSize, setServingSize] = useState(item?.servingSize ?? "")
  const [prepMinutes, setPrepMinutes] = useState(item?.prepMinutes?.toString() ?? "")
  const [calories, setCalories] = useState(item?.caloriesKcal?.toString() ?? "")
  const [errors, setErrors] = useState<Record<string, string>>({})
  // The optional details start folded unless one is already set.
  const [moreOpen, setMoreOpen] = useState(
    Boolean(item?.servingSize || item?.prepMinutes || (item?.caloriesKcal ?? null) !== null),
  )
  const [pending, startTransition] = useTransition()
  const request = useRequestId()
  const nameRef = useRef<HTMLInputElement>(null)
  /** Set by "Add & add another": keep the pop-up open for the next item after saving. */
  const addAnother = useRef(false)

  function resetForNewItem() {
    // Category stays, so a run of items lands in the same category.
    setImageUrl(null)
    setName("")
    setPrice("")
    setDescription("")
    setIsAvailable(true)
    setIsVisible(true)
    setIsFeatured(false)
    setServingSize("")
    setPrepMinutes("")
    setCalories("")
    setMoreOpen(false)
  }

  function openDetails() {
    setMoreOpen(true)
    requestAnimationFrame(() => document.getElementById("item-serving")?.focus())
  }

  function onSubmit() {
    const again = addAnother.current
    addAnother.current = false
    startTransition(async () => {
      const result = await saveItem({
        restaurantId,
        requestId: request.current(),
        itemId: item?.id,
        categoryId,
        name,
        description,
        price,
        servingSize,
        prepMinutes,
        calories,
        // Sizes are off in the UI for now (the backend still supports them): always one price.
        variants: [],
        imageUrl: imageUrl ?? "",
        isAvailable,
        isVisible,
        isFeatured,
      })
      if (result.ok) {
        request.next()
        setErrors({})
        if (item) {
          toast.success(result.message ?? "Saved.")
          setOpen(false)
        } else if (again) {
          toast.success(`Added ${name.trim()}. Add the next one.`)
          resetForNewItem()
          requestAnimationFrame(() => nameRef.current?.focus())
        } else {
          toast.success(result.message ?? "Saved.")
          setOpen(false)
          resetForNewItem()
        }
      } else {
        const fieldErrors = result.fieldErrors ?? {}
        setErrors(fieldErrors)
        if (fieldErrors.servingSize || fieldErrors.prepMinutes || fieldErrors.calories) setMoreOpen(true)
        // Focus the first invalid field once the errors have rendered.
        requestAnimationFrame(() =>
          document.querySelector<HTMLElement>("[data-slot=dialog-content] [aria-invalid=true]")?.focus(),
        )
        toast.error(result.error)
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent
        showCloseButton={false}
        // Tablet and desktop: start in Name. Phones keep the default, so the keyboard doesn't cover the form.
        onOpenAutoFocus={(e) => {
          if (!window.matchMedia("(min-width: 640px)").matches) return
          e.preventDefault()
          nameRef.current?.focus()
        }}
        className={cn(
          "max-h-[94dvh] gap-0 overflow-y-auto overscroll-contain p-0 sm:max-w-xl",
          // Phones: a full-screen sheet instead of a floating card (steady when the keyboard opens).
          "max-sm:inset-0 max-sm:flex max-sm:h-dvh max-sm:max-h-none max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:flex-col max-sm:rounded-none max-sm:border-0",
        )}
      >
        <DialogHeader className="px-5 pt-5 pr-14 pb-1 text-left max-sm:pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-6">
          <DialogTitle className="font-heading text-xl">{item ? "Edit item" : "Add item"}</DialogTitle>
          <DialogDescription>Only a name and price are needed. Everything else is optional.</DialogDescription>
        </DialogHeader>
        {/* 44px target on phones; the usual small close from 640px. */}
        <DialogClose className="absolute top-[max(0.5rem,env(safe-area-inset-top))] right-2 grid size-11 place-items-center rounded-full text-foreground/80 hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring sm:top-4 sm:right-4 sm:size-auto sm:rounded-xs sm:opacity-70 sm:hover:bg-transparent sm:hover:opacity-100">
          <XIcon className="size-5 sm:size-4" aria-hidden />
          <span className="sr-only">Close</span>
        </DialogClose>

        <form action={onSubmit} noValidate className="max-sm:flex max-sm:flex-1 max-sm:flex-col">
          <div className="space-y-4 px-5 pt-4 pb-5 max-sm:flex-1 sm:px-6">
            {/* Photo beside name / category / price */}
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-4 gap-y-3">
              <div className="sm:row-span-2">
                <PhotoTile restaurantId={restaurantId} value={imageUrl} onChange={setImageUrl} />
              </div>
              <div className="min-w-0 self-center sm:self-start">
                <FormField id="item-name" label="Name" error={errors.name}>
                  <Input
                    ref={nameRef}
                    id="item-name"
                    name="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Chicken Karahi"
                    maxLength={NAME_MAX}
                    required
                    className="h-11"
                    aria-invalid={errors.name ? true : undefined}
                    aria-describedby={describedBy("item-name", errors.name)}
                  />
                </FormField>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <div className="grid grid-cols-2 gap-3 [&>*]:min-w-0">
                  <FormField id="item-category" label="Category" error={errors.categoryId}>
                    <Select value={categoryId} onValueChange={setCategoryId}>
                      <SelectTrigger id="item-category" className="w-full data-[size=default]:h-11">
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
                  <FormField id="item-price" label={`Price (${currency})`} error={errors.price}>
                    <Adorned adornment={currency}>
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
                    </Adorned>
                  </FormField>
                </div>
              </div>
            </div>

            <FormField id="item-description" label="Description (optional)" hint={DESCRIPTION_HINT} error={errors.description}>
              <Textarea
                id="item-description"
                name="description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Slow-cooked with tomatoes, ginger and green chillies"
                maxLength={DESCRIPTION_MAX}
                className="min-h-20"
                aria-invalid={errors.description ? true : undefined}
                aria-describedby={describedBy("item-description", errors.description, DESCRIPTION_HINT)}
              />
              <Counter value={description.length} max={DESCRIPTION_MAX} />
            </FormField>

            {moreOpen ? null : (
              <button
                type="button"
                onClick={openDetails}
                aria-controls="item-more-section"
                aria-expanded={false}
                className="pressable flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-dashed bg-white px-4 text-sm font-medium text-muted-foreground hover:border-brand-black/30 hover:text-foreground"
              >
                <PlusIcon className="size-4" aria-hidden /> Serving size, prep time, calories
              </button>
            )}

            <section id="item-more-section" aria-labelledby="item-more" hidden={!moreOpen} className="space-y-3">
              <Divider id="item-more">More details · optional</Divider>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 [&>*]:min-w-0">
                <div className="col-span-2 sm:col-span-1">
                  <FormField id="item-serving" label="Serving size" error={errors.servingSize}>
                    <Adorned adornment={<UtensilsIcon />}>
                      <Input
                        id="item-serving"
                        value={servingSize}
                        onChange={(e) => setServingSize(e.target.value)}
                        placeholder="Serves 2"
                        maxLength={40}
                        className="h-11 pl-9"
                        aria-invalid={errors.servingSize ? true : undefined}
                        aria-describedby={describedBy("item-serving", errors.servingSize)}
                      />
                    </Adorned>
                  </FormField>
                </div>
                <FormField id="item-prep" label="Prep time (min)" error={errors.prepMinutes}>
                  <Adorned adornment={<TimerIcon />}>
                    <Input
                      id="item-prep"
                      value={prepMinutes}
                      onChange={(e) => setPrepMinutes(e.target.value.replace(/\D/g, "").slice(0, 3))}
                      inputMode="numeric"
                      placeholder="15"
                      className="h-11 pl-9 tabular-nums"
                      aria-invalid={errors.prepMinutes ? true : undefined}
                      aria-describedby={describedBy("item-prep", errors.prepMinutes)}
                    />
                  </Adorned>
                </FormField>
                <FormField id="item-calories" label="Calories (kcal)" error={errors.calories}>
                  <Adorned adornment={<FlameIcon />}>
                    <Input
                      id="item-calories"
                      value={calories}
                      onChange={(e) => setCalories(e.target.value.replace(/\D/g, "").slice(0, 5))}
                      inputMode="numeric"
                      placeholder="450"
                      className="h-11 pl-9 tabular-nums"
                      aria-invalid={errors.calories ? true : undefined}
                      aria-describedby={describedBy("item-calories", errors.calories)}
                    />
                  </Adorned>
                </FormField>
              </div>
            </section>

            <section aria-labelledby="item-visibility" className="space-y-3">
              <Divider id="item-visibility">Visibility</Divider>
              <div className="divide-y overflow-hidden rounded-2xl border">
                <SwitchRow
                  title="Available"
                  body="Turn off when it runs out. Guests see “Sold out”."
                  checked={isAvailable}
                  onChange={setIsAvailable}
                />
                <SwitchRow title="Show on menu" body="Off hides it from guests." checked={isVisible} onChange={setIsVisible} />
                <SwitchRow
                  title="Featured"
                  body="Shown at the top of your menu and on your page."
                  checked={isFeatured}
                  onChange={setIsFeatured}
                />
              </div>
            </section>
          </div>

          <DialogFooter className="sticky bottom-0 flex-row gap-2 border-t bg-background/95 px-5 py-4 backdrop-blur max-sm:pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6 [&>*]:flex-1 sm:[&>*]:flex-none">
            <DialogClose asChild>
              {/* Phones adding an item: ✕ closes, so the row has room for "Add & add another". */}
              <Button type="button" variant="outline" className={cn("h-11 bg-white", !item && "max-sm:hidden")}>
                Cancel
              </Button>
            </DialogClose>
            {item ? null : (
              // type="button" so Enter in a field still means "Add item" (the form's default button).
              <Button
                type="button"
                variant="outline"
                className="h-11 bg-white"
                disabled={pending}
                onClick={(e) => {
                  addAnother.current = true
                  e.currentTarget.form?.requestSubmit()
                }}
              >
                Add &amp; add another
              </Button>
            )}
            <Button
              type="submit"
              className="h-11"
              disabled={pending}
              onClick={() => {
                addAnother.current = false
              }}
            >
              {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              {item ? "Save item" : "Add item"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
