"use client"

import { useState, useTransition, type ReactNode } from "react"
import { CameraIcon, FlameIcon, Loader2Icon, PlusIcon, TimerIcon, Trash2Icon, UtensilsIcon, XIcon } from "lucide-react"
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
import { MAX_VARIANTS } from "../schemas"

const NAME_MAX = 80
const DESCRIPTION_MAX = 500

type SizeRow = { label: string; price: string }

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

/** Small uppercase divider heading inside the form. */
function Divider({ id, children }: { id: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 pt-1">
      <h3 id={id} className="shrink-0 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {children}
      </h3>
      <span aria-hidden className="h-px flex-1 bg-border" />
    </div>
  )
}

function Counter({ id, value, max }: { id: string; value: number; max: number }) {
  return (
    <p id={id} className={cn("text-right text-xs tabular-nums", value > max ? "text-destructive" : "text-muted-foreground")}>
      {value}/{max}
    </p>
  )
}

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
  const upload = useImageUpload({ restaurantId, kind: "menu", onChange })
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

/** Cheapest size price as typed. */
function cheapest(rows: SizeRow[]): string {
  const values = rows.map((v) => Number(v.price)).filter((n) => Number.isFinite(n) && n > 0)
  return values.length ? String(Math.min(...values)) : ""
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

  const pricingSwitch = (
    <div role="group" aria-label="Pricing" className="inline-flex gap-1 rounded-xl bg-muted p-1">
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
              "inline-flex min-h-9 items-center rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition-colors",
              active ? "bg-brand-black text-white shadow-sm" : "text-muted-foreground hover:bg-white hover:text-foreground",
            )}
          >
            {label}
          </button>
        )
      })}
    </div>
  )

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[94dvh] gap-0 overflow-y-auto p-0 sm:max-w-xl">
        <DialogHeader className="px-5 pt-5 pb-1 sm:px-6">
          <DialogTitle className="font-heading text-xl">{item ? "Edit item" : "Add item"}</DialogTitle>
          <DialogDescription>Prices are shown in {currency}.</DialogDescription>
        </DialogHeader>

        <form action={onSubmit} noValidate>
          <div className="space-y-4 px-5 pt-4 pb-5 sm:px-6">
            {/* Photo beside name / category / price */}
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-4 gap-y-3">
              <div className="sm:row-span-2">
                <PhotoTile restaurantId={restaurantId} value={imageUrl} onChange={setImageUrl} />
              </div>
              <div className="min-w-0 self-center sm:self-start">
                <FormField id="item-name" label="Name" error={errors.name}>
                  <Input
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
                <div className={cn("grid gap-3 [&>*]:min-w-0", !hasSizes && "grid-cols-2")}>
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
                  {hasSizes ? null : (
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
                  )}
                </div>
              </div>
            </div>

            {/* Pricing mode + sizes */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                {pricingSwitch}
                <span className="text-xs text-muted-foreground">
                  {hasSizes ? "Menu shows “from” the cheapest." : "For Half / Full, Small / Large…"}
                </span>
              </div>
              {hasSizes ? (
                <div className="space-y-2 rounded-2xl bg-muted/40 p-3">
                  {variants.map((v, i) => {
                    const labelError = errors[`variants.${i}.label`]
                    const priceError = errors[`variants.${i}.price`]
                    return (
                      <div key={i} className="space-y-1">
                        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,8.5rem)_2.75rem] items-center gap-2">
                          <Input
                            aria-label={`Size ${i + 1}`}
                            value={v.label}
                            onChange={(e) => setVariant(i, { label: e.target.value })}
                            placeholder={["Half", "Full", "Family"][i] ?? "Size"}
                            maxLength={30}
                            className="h-11 bg-white"
                            aria-invalid={labelError ? true : undefined}
                          />
                          <Adorned adornment={currency}>
                            <Input
                              aria-label={`Size ${i + 1} price (${currency})`}
                              value={v.price}
                              onChange={(e) => setVariant(i, { price: e.target.value })}
                              inputMode="decimal"
                              placeholder="0"
                              className="h-11 bg-white pl-11 tabular-nums"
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
                      variant="ghost"
                      size="sm"
                      className="h-9"
                      onClick={() => setVariants((list) => [...list, { label: "", price: "" }])}
                    >
                      <PlusIcon aria-hidden /> Add size
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>

            <FormField id="item-description" label="Description (optional)" error={errors.description}>
              <Textarea
                id="item-description"
                name="description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What's in it, how it's cooked, spice level…"
                className="min-h-20"
                aria-describedby="item-description-count"
              />
              <Counter id="item-description-count" value={description.length} max={DESCRIPTION_MAX} />
            </FormField>

            <section aria-labelledby="item-more" className="space-y-3">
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
                  body="Off when it runs out — guests see it as unavailable."
                  checked={isAvailable}
                  onChange={setIsAvailable}
                />
                <SwitchRow
                  title="Show on public menu"
                  body="Off hides it from guests completely."
                  checked={isVisible}
                  onChange={setIsVisible}
                />
                <SwitchRow
                  title="Featured"
                  body="Highlighted on your page and at the top of the menu."
                  checked={isFeatured}
                  onChange={setIsFeatured}
                />
              </div>
            </section>
          </div>

          <DialogFooter className="sticky bottom-0 flex-row gap-2 border-t bg-background/95 px-5 py-4 backdrop-blur sm:px-6 [&>*]:flex-1 sm:[&>*]:flex-none">
            <DialogClose asChild>
              <Button type="button" variant="outline" className="h-11 bg-white">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" className="h-11" disabled={pending}>
              {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              {item ? "Save item" : "Add item"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
