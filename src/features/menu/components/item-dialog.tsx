"use client"

import { useState, useTransition, type ReactNode } from "react"
import {
  CheckCircle2Icon,
  EyeIcon,
  FlameIcon,
  ImageIcon,
  Loader2Icon,
  PlusIcon,
  StarIcon,
  TimerIcon,
  Trash2Icon,
  UtensilsIcon,
} from "lucide-react"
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
import { MAX_VARIANTS } from "../schemas"

const NAME_MAX = 80
const DESCRIPTION_MAX = 500

type SizeRow = { label: string; price: string }

/** One labelled switch, shown as a tappable option row. */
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

/** A titled group of fields inside the editor. */
function Panel({
  id,
  title,
  hint,
  action,
  children,
}: {
  id: string
  title: string
  hint?: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section aria-labelledby={id} className="rounded-2xl border bg-white p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="min-w-0">
          <h3 id={id} className="font-heading text-base font-bold">
            {title}
          </h3>
          {hint ? <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

function Counter({ id, value, max }: { id: string; value: number; max: number }) {
  return (
    <p id={id} className={cn("text-right text-xs tabular-nums", value > max ? "text-destructive" : "text-muted-foreground")}>
      {value}/{max}
    </p>
  )
}

/** Cheapest size price as typed, for the preview ("from PKR …"). */
function cheapest(rows: SizeRow[]): string {
  const values = rows.map((v) => Number(v.price)).filter((n) => Number.isFinite(n) && n > 0)
  return values.length ? String(Math.min(...values)) : ""
}

/** Text input with a small icon or currency code inside on the left. */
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
  const [variants, setVariants] = useState<SizeRow[]>(
    item?.variants.map((v) => ({ label: v.label, price: minorToMajorInput(v.priceMinor) })) ?? [],
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, startTransition] = useTransition()
  const request = useRequestId()
  const hasSizes = variants.length > 0

  function setVariant(index: number, patch: Partial<SizeRow>) {
    setVariants((list) => list.map((v, i) => (i === index ? { ...v, ...patch } : v)))
  }

  function choosePricing(mode: "one" | "sizes") {
    if (mode === "sizes" && !hasSizes) {
      setVariants([
        { label: "Half", price },
        { label: "Full", price: "" },
      ])
    } else if (mode === "one" && hasSizes) {
      if (!price) setPrice(cheapest(variants))
      setVariants([])
    }
  }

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
        servingSize,
        prepMinutes,
        calories,
        variants,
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
          setServingSize("")
          setPrepMinutes("")
          setCalories("")
          setVariants([])
        }
      } else {
        setErrors(result.fieldErrors ?? {})
        toast.error(result.error)
      }
    })
  }

  const categoryName = categories.find((c) => c.id === categoryId)?.name
  const meta = [servingSize, prepMinutes && `${prepMinutes} min`, calories && `${calories} kcal`].filter(Boolean).join(" · ")

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[94dvh] gap-0 overflow-y-auto p-0 sm:max-w-4xl">
        <DialogHeader className="border-b px-5 pt-5 pb-4 sm:px-6">
          <DialogTitle className="font-heading text-xl">{item ? "Edit item" : "Add item"}</DialogTitle>
          <DialogDescription>
            {categoryName ? `In ${categoryName}. ` : ""}Prices are shown in {currency}.
          </DialogDescription>
        </DialogHeader>

        <form action={onSubmit} noValidate>
          <div className="grid gap-5 bg-muted/30 px-5 py-5 sm:px-6 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] [&>*]:min-w-0">
            {/* Left: photo and a live preview; pinned while the form scrolls on larger screens. */}
            <div className="space-y-4 md:sticky md:top-0 md:self-start">
              <div className="rounded-2xl border bg-white p-4">
                <ImageUpload
                  restaurantId={restaurantId}
                  kind="menu"
                  label="Photo (optional)"
                  value={imageUrl}
                  onChange={setImageUrl}
                />
              </div>
              <div aria-hidden className="rounded-2xl border bg-white p-3">
                <p className="mb-2 text-[0.6875rem] font-semibold tracking-wide text-muted-foreground uppercase">
                  How guests see it
                </p>
                <div className={cn("rounded-xl border p-3", !isVisible && "opacity-50")}>
                  <div className="flex gap-3">
                    {imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- small preview of the uploaded photo
                      <img src={imageUrl} alt="" className="size-14 shrink-0 rounded-lg object-cover" />
                    ) : (
                      <span className="grid size-14 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                        <ImageIcon className="size-5" />
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          "block text-sm font-semibold break-words",
                          !isAvailable && "text-muted-foreground line-through",
                        )}
                      >
                        {name || "Item name"}
                      </span>
                      <span className="mt-0.5 block text-sm font-semibold tabular-nums">
                        {hasSizes ? "from " : ""}
                        {currency} {(hasSizes ? cheapest(variants) : price) || "0"}
                      </span>
                    </span>
                  </div>
                  {description ? (
                    <p className="mt-2 line-clamp-2 text-xs break-words text-muted-foreground">{description}</p>
                  ) : null}
                  {meta ? <p className="mt-1 text-[0.6875rem] break-words text-muted-foreground">{meta}</p> : null}
                  {hasSizes || isFeatured || !isAvailable || !isVisible ? (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {variants.map((v, i) => (
                        <span key={i} className="rounded-full border px-2 py-0.5 text-[0.625rem] font-semibold tabular-nums">
                          {v.label || "Size"} · {v.price || "0"}
                        </span>
                      ))}
                      {isFeatured ? (
                        <span className="rounded-full bg-brand-lime px-2 py-0.5 text-[0.625rem] font-bold">Featured</span>
                      ) : null}
                      {!isAvailable ? (
                        <span className="rounded-full bg-muted px-2 py-0.5 text-[0.625rem] font-bold">Unavailable</span>
                      ) : null}
                      {!isVisible ? (
                        <span className="rounded-full bg-muted px-2 py-0.5 text-[0.625rem] font-bold">Hidden</span>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Right: the form, in four panels. */}
            <div className="space-y-4">
              <Panel id="item-basics" title="Basics">
                <div className="space-y-4">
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
                    <Textarea
                      id="item-description"
                      name="description"
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="What's in it, how it's cooked, spice level…"
                      className="min-h-24"
                      aria-describedby="item-description-count"
                    />
                    <Counter id="item-description-count" value={description.length} max={DESCRIPTION_MAX} />
                  </FormField>
                </div>
              </Panel>

              <Panel
                id="item-pricing"
                title="Pricing"
                hint={
                  hasSizes ? "Guests see every size. Lists show “from” the cheapest." : "One price, or sizes like Half / Full."
                }
                action={
                  <div role="group" aria-label="Pricing" className="flex gap-1 rounded-xl bg-muted p-1">
                    {(
                      [
                        ["one", "One price"],
                        ["sizes", "Sizes"],
                      ] as const
                    ).map(([mode, label]) => {
                      const active = mode === "sizes" ? hasSizes : !hasSizes
                      return (
                        <button
                          key={mode}
                          type="button"
                          aria-pressed={active}
                          onClick={() => choosePricing(mode)}
                          className={cn(
                            "inline-flex min-h-9 items-center rounded-lg px-3 text-sm font-semibold whitespace-nowrap transition-colors",
                            active
                              ? "bg-brand-black text-white shadow-sm"
                              : "text-muted-foreground hover:bg-white hover:text-foreground",
                          )}
                        >
                          {label}
                        </button>
                      )
                    })}
                  </div>
                }
              >
                {hasSizes ? (
                  <div className="space-y-2">
                    <div
                      aria-hidden
                      className="grid grid-cols-[minmax(0,1fr)_minmax(0,9rem)_2.75rem] gap-2 px-1 text-xs font-medium text-muted-foreground"
                    >
                      <span>Size</span>
                      <span>Price ({currency})</span>
                    </div>
                    {variants.map((v, i) => {
                      const labelError = errors[`variants.${i}.label`]
                      const priceError = errors[`variants.${i}.price`]
                      return (
                        <div key={i} className="space-y-1">
                          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,9rem)_2.75rem] items-center gap-2">
                            <Input
                              aria-label={`Size ${i + 1}`}
                              value={v.label}
                              onChange={(e) => setVariant(i, { label: e.target.value })}
                              placeholder={["Half", "Full", "Family"][i] ?? "Size"}
                              maxLength={30}
                              className="h-11"
                              aria-invalid={labelError ? true : undefined}
                            />
                            <Adorned adornment={currency}>
                              <Input
                                aria-label={`Size ${i + 1} price (${currency})`}
                                value={v.price}
                                onChange={(e) => setVariant(i, { price: e.target.value })}
                                inputMode="decimal"
                                placeholder="0"
                                className="h-11 pl-11 tabular-nums"
                                aria-invalid={priceError ? true : undefined}
                              />
                            </Adorned>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-lg"
                              aria-label={`Remove size ${v.label || i + 1}`}
                              disabled={variants.length <= 2}
                              onClick={() => setVariants((list) => list.filter((_, j) => j !== i))}
                            >
                              <Trash2Icon aria-hidden />
                            </Button>
                          </div>
                          {labelError || priceError ? (
                            <p className="px-1 text-xs text-destructive" role="alert">
                              {labelError ?? priceError}
                            </p>
                          ) : null}
                        </div>
                      )
                    })}
                    {errors.variants ? (
                      <p className="px-1 text-xs text-destructive" role="alert">
                        {errors.variants}
                      </p>
                    ) : null}
                    {variants.length < MAX_VARIANTS ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-9 bg-white"
                        onClick={() => setVariants((list) => [...list, { label: "", price: "" }])}
                      >
                        <PlusIcon aria-hidden /> Add size
                      </Button>
                    ) : null}
                  </div>
                ) : (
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
                        className="h-11 pl-12 tabular-nums sm:max-w-56"
                        aria-invalid={errors.price ? true : undefined}
                        aria-describedby={describedBy("item-price", errors.price)}
                      />
                    </Adorned>
                  </FormField>
                )}
              </Panel>

              <Panel id="item-more" title="More details" hint="Optional. Shown under the item name on your menu.">
                <div className="grid gap-3 sm:grid-cols-3 [&>*]:min-w-0">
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
              </Panel>

              <Panel id="item-visibility" title="Visibility">
                <div className="space-y-2">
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
                </div>
              </Panel>
            </div>
          </div>

          <DialogFooter className="sticky bottom-0 flex-row gap-2 border-t bg-background/95 px-5 py-4 backdrop-blur sm:px-6 [&>*]:flex-1 sm:[&>*]:flex-none">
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
