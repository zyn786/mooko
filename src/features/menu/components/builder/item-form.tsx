"use client"

import { useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react"
import { ChevronDownIcon, FlameIcon, Loader2Icon, PlusIcon, TimerIcon, Trash2Icon, UtensilsIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { describedBy, FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { minorToMajorInput } from "@/lib/money"
import { useRequestId } from "@/lib/use-request-id"
import { saveItem } from "../../actions"
import type { MenuItem } from "../../queries"
import { MAX_VARIANTS } from "../../schemas"
import { PhotoField } from "./photo-field"

const NAME_MAX = 80
const DESCRIPTION_MAX = 500

type SizeRow = { label: string; price: string }

type Values = {
  categoryId: string
  imageUrl: string | null
  name: string
  price: string
  description: string
  servingSize: string
  prepMinutes: string
  calories: string
  variants: SizeRow[]
  isAvailable: boolean
  isVisible: boolean
  isFeatured: boolean
}

function initialValues(item: MenuItem | undefined, categoryId: string): Values {
  return {
    categoryId: item?.categoryId ?? categoryId,
    imageUrl: item?.imageUrl ?? null,
    name: item?.name ?? "",
    price: item ? minorToMajorInput(item.priceMinor) : "",
    description: item?.description ?? "",
    servingSize: item?.servingSize ?? "",
    prepMinutes: item?.prepMinutes?.toString() ?? "",
    calories: item?.caloriesKcal?.toString() ?? "",
    variants: item?.variants.map((v) => ({ label: v.label, price: minorToMajorInput(v.priceMinor) })) ?? [],
    isAvailable: item?.isAvailable ?? true,
    isVisible: item?.isVisible ?? true,
    isFeatured: item?.isFeatured ?? false,
  }
}

/** Cheapest size price as typed. */
function cheapest(rows: SizeRow[]): string {
  const values = rows.map((v) => Number(v.price)).filter((n) => Number.isFinite(n) && n > 0)
  return values.length ? String(Math.min(...values)) : ""
}

/**
 * Create and edit form for a menu item, used in the inline editor pane and in sheets.
 * Order: photo, name, price, category, description; optional details folded; visibility last.
 * Body scrolls; the Cancel / Save bar stays at the bottom.
 */
export function ItemForm({
  restaurantId,
  categories,
  currency,
  item,
  defaultCategoryId,
  onSaved,
  onCancel,
  onDirtyChange,
}: {
  restaurantId: string
  categories: { id: string; name: string }[]
  currency: string
  item?: MenuItem
  defaultCategoryId: string
  onSaved: (id: string, created: boolean) => void
  onCancel: () => void
  onDirtyChange: (dirty: boolean) => void
}) {
  const start = useMemo(() => initialValues(item, defaultCategoryId), [item, defaultCategoryId])
  const [v, setV] = useState<Values>(start)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [moreOpen, setMoreOpen] = useState(Boolean(item?.servingSize || item?.prepMinutes || item?.caloriesKcal !== null && item?.caloriesKcal !== undefined))
  const [pending, startTransition] = useTransition()
  const request = useRequestId()
  const formRef = useRef<HTMLFormElement>(null)
  const hasSizes = v.variants.length > 0
  const dirty = JSON.stringify(v) !== JSON.stringify(start)

  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange])

  function set<K extends keyof Values>(key: K, value: Values[K]) {
    setV((prev) => ({ ...prev, [key]: value }))
  }
  function setVariant(index: number, patch: Partial<SizeRow>) {
    setV((prev) => ({ ...prev, variants: prev.variants.map((s, i) => (i === index ? { ...s, ...patch } : s)) }))
  }
  function choosePricing(mode: "one" | "sizes") {
    if (mode === "sizes" && !hasSizes) {
      set("variants", [
        { label: "Half", price: v.price },
        { label: "Full", price: "" },
      ])
    } else if (mode === "one" && hasSizes) {
      setV((prev) => ({ ...prev, price: prev.price || cheapest(prev.variants), variants: [] }))
    }
  }

  function onSubmit() {
    startTransition(async () => {
      const result = await saveItem({
        restaurantId,
        requestId: item ? undefined : request.current(),
        itemId: item?.id,
        ...v,
        imageUrl: v.imageUrl ?? "",
      })
      if (result.ok) {
        request.next()
        setErrors({})
        onDirtyChange(false)
        toast.success(result.message ?? "Saved.")
        onSaved(result.data?.id ?? item?.id ?? "", !item)
      } else {
        const fieldErrors = result.fieldErrors ?? {}
        setErrors(fieldErrors)
        if (["servingSize", "prepMinutes", "calories"].some((k) => fieldErrors[k])) setMoreOpen(true)
        toast.error(result.error)
        // Focus the first invalid field once React has rendered the errors.
        requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus())
      }
    })
  }

  const detailsSet = [v.servingSize, v.prepMinutes, v.calories].filter(Boolean).length

  return (
    <form ref={formRef} action={onSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 pt-1 pb-6 sm:px-5">
        {/* Photo + name */}
        <div className="flex items-start gap-4">
          <PhotoField restaurantId={restaurantId} value={v.imageUrl} onChange={(url) => set("imageUrl", url)} />
          <div className="min-w-0 flex-1">
            <FormField id="item-name" label="Name" error={errors.name}>
              <Input
                id="item-name"
                value={v.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g. Chicken Karahi"
                maxLength={NAME_MAX}
                dir="auto"
                autoComplete="off"
                required
                className="h-11"
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={describedBy("item-name", errors.name) ?? "item-name-count"}
              />
            </FormField>
            <Counter id="item-name-count" value={v.name.length} max={NAME_MAX} />
          </div>
        </div>

        {/* Price */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium">
              Price
            </p>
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
                      "relative hit-target inline-flex min-h-9 items-center rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition-colors",
                      active ? "bg-brand-black text-white shadow-sm" : "text-muted-foreground hover:bg-white hover:text-foreground",
                    )}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          </div>
          {hasSizes ? (
            <div className="space-y-2 rounded-2xl bg-muted/40 p-3">
              <p className="text-xs text-muted-foreground">For Half / Full, Small / Large… The menu shows “from” the cheapest.</p>
              {v.variants.map((s, i) => {
                const labelError = errors[`variants.${i}.label`]
                const priceError = errors[`variants.${i}.price`]
                return (
                  <div key={i} className="space-y-1">
                    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,8rem)_2.75rem] items-center gap-2">
                      <Input
                        aria-label={`Size ${i + 1}`}
                        value={s.label}
                        onChange={(e) => setVariant(i, { label: e.target.value })}
                        placeholder={["Half", "Full", "Family"][i] ?? "Size"}
                        maxLength={30}
                        dir="auto"
                        className="h-11 bg-white"
                        aria-invalid={labelError ? true : undefined}
                      />
                      <Adorned adornment={currency}>
                        <Input
                          aria-label={`Size ${i + 1} price (${currency})`}
                          value={s.price}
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
                        aria-label={`Remove size ${s.label || i + 1}`}
                        disabled={v.variants.length <= 2}
                        onClick={() => set("variants", v.variants.filter((_, j) => j !== i))}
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
              {v.variants.length < MAX_VARIANTS ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-9"
                  onClick={() => set("variants", [...v.variants, { label: "", price: "" }])}
                >
                  <PlusIcon aria-hidden /> Add size
                </Button>
              ) : null}
            </div>
          ) : (
            <FormField id="item-price" label={`Price (${currency})`} error={errors.price} className="[&>label]:sr-only">
              <Adorned adornment={currency}>
                <Input
                  id="item-price"
                  inputMode="decimal"
                  placeholder="650"
                  value={v.price}
                  onChange={(e) => set("price", e.target.value)}
                  required
                  className="h-11 pl-12 tabular-nums"
                  aria-invalid={errors.price ? true : undefined}
                  aria-describedby={describedBy("item-price", errors.price)}
                />
              </Adorned>
            </FormField>
          )}
        </div>

        <FormField id="item-category" label="Category" error={errors.categoryId}>
          <Select value={v.categoryId} onValueChange={(value) => set("categoryId", value)}>
            <SelectTrigger
              id="item-category"
              className="h-11 w-full"
              aria-invalid={errors.categoryId ? true : undefined}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {categories.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  <span dir="auto">{c.name}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>

        <div>
          <FormField id="item-description" label="Description (optional)" error={errors.description}>
            <Textarea
              id="item-description"
              rows={3}
              value={v.description}
              onChange={(e) => set("description", e.target.value)}
              placeholder="What's in it, how it's cooked, spice level…"
              dir="auto"
              aria-invalid={errors.description ? true : undefined}
              aria-describedby={describedBy("item-description", errors.description) ?? "item-description-count"}
            />
          </FormField>
          <Counter id="item-description-count" value={v.description.length} max={DESCRIPTION_MAX} />
        </div>

        {/* Optional details, folded */}
        <section className="rounded-2xl border">
          <button
            type="button"
            aria-expanded={moreOpen}
            aria-controls="item-more"
            onClick={() => setMoreOpen((o) => !o)}
            className="flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl px-4 text-left"
          >
            <span>
              <span className="block text-sm font-medium">More details</span>
              <span className="block text-xs text-muted-foreground">
                {detailsSet ? `${detailsSet} of 3 added` : "Serving size, prep time, calories. Optional."}
              </span>
            </span>
            <ChevronDownIcon className={cn("size-4 shrink-0 transition-transform", moreOpen && "rotate-180")} aria-hidden />
          </button>
          <div id="item-more" hidden={!moreOpen} className="grid grid-cols-2 gap-3 border-t px-4 pt-3 pb-4 [&>*]:min-w-0">
            <div className="col-span-2">
              <FormField id="item-serving" label="Serving size" error={errors.servingSize}>
                <Adorned adornment={<UtensilsIcon />}>
                  <Input
                    id="item-serving"
                    value={v.servingSize}
                    onChange={(e) => set("servingSize", e.target.value)}
                    placeholder="Serves 2"
                    maxLength={40}
                    dir="auto"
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
                  value={v.prepMinutes}
                  onChange={(e) => set("prepMinutes", e.target.value.replace(/\D/g, "").slice(0, 3))}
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
                  value={v.calories}
                  onChange={(e) => set("calories", e.target.value.replace(/\D/g, "").slice(0, 5))}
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

        <section aria-labelledby="item-visibility" className="space-y-2">
          <h3 id="item-visibility" className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Visibility
          </h3>
          <div className="divide-y overflow-hidden rounded-2xl border bg-white">
            <SwitchRow
              title="Available"
              body="Off when it runs out. Guests see it as sold out."
              checked={v.isAvailable}
              onChange={(value) => set("isAvailable", value)}
            />
            <SwitchRow
              title="Show on public menu"
              body="Off hides it from guests completely."
              checked={v.isVisible}
              onChange={(value) => set("isVisible", value)}
            />
            <SwitchRow
              title="Featured"
              body="Highlighted at the top of your menu and page."
              checked={v.isFeatured}
              onChange={(value) => set("isFeatured", value)}
            />
          </div>
        </section>
      </div>

      <div className="safe-pb flex shrink-0 gap-2 border-t bg-background px-4 py-3 sm:px-5 [&>*]:flex-1">
        <Button type="button" variant="outline" className="h-11 bg-white" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" className="h-11" disabled={pending}>
          {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
          {item ? "Save item" : "Add item"}
        </Button>
      </div>
    </form>
  )
}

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
    <label className="flex min-h-14 cursor-pointer items-center gap-3 px-4 py-2.5">
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{title}</span>
        <span className="block text-xs text-muted-foreground">{body}</span>
      </span>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={title} />
    </label>
  )
}

export function Counter({ id, value, max }: { id: string; value: number; max: number }) {
  return (
    <p
      id={id}
      className={cn("mt-1 text-right text-xs tabular-nums", value > max ? "text-destructive" : "text-muted-foreground")}
    >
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
