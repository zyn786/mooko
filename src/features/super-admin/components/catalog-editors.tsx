"use client"

import { useState, useTransition } from "react"
import { ArrowDownIcon, ArrowUpIcon, Loader2Icon, PencilIcon, PlusIcon } from "lucide-react"
import { toast } from "sonner"
import { cn } from "cn"
import { FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { StableText } from "@/components/ui/stable-text"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { minorToMajorInput } from "@/lib/money"
import { savePlan, saveCategory } from "../actions"
import { PLAN_LIMIT_KEYS, type V2PlanLimitKey } from "../schemas"

type Category = { id?: string; slug: string; name: string; sortOrder: number; isActive: boolean; restaurants?: number }

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)

/**
 * All categories, in the order owners see them in the category picker. Position is shown as
 * #1, #2… and changed with up/down buttons (sort_order is stored as 10, 20, 30… internally).
 */
export function CategoryList({ categories }: { categories: (Category & { id: string })[] }) {
  const [pending, startTransition] = useTransition()

  function move(index: number, dir: -1 | 1) {
    const target = index + dir
    if (target < 0 || target >= categories.length) return
    const next = [...categories]
    ;[next[index], next[target]] = [next[target]!, next[index]!]
    startTransition(async () => {
      // Renumber 10, 20, 30… and save only rows whose position changed (usually just the two
      // swapped rows). Each row is its own save, so if one fails the rows already saved are put
      // back: the order is never left half-changed.
      const changed = next.map((c, i) => ({ c, order: (i + 1) * 10 })).filter(({ c, order }) => c.sortOrder !== order)
      const save = (c: Category & { id: string }, order: number) =>
        saveCategory({ id: c.id, name: c.name, slug: c.slug, sortOrder: String(order), isActive: c.isActive })
      const saved: (Category & { id: string })[] = []
      for (const { c, order } of changed) {
        const result = await save(c, order)
        if (!result.ok) {
          for (const done of saved) await save(done, done.sortOrder)
          toast.error(`${result.error} The order was left as it was.`)
          return
        }
        saved.push(c)
      }
      toast.success(`${categories[index]!.name} moved ${dir < 0 ? "up" : "down"}.`)
    })
  }

  return (
    <ol aria-label="All categories" className="divide-y overflow-hidden rounded-2xl bg-white border">
      {categories.map((c, i) => (
        <li key={c.id}>
          <CategoryListItem
            category={c}
            position={i + 1}
            canUp={i > 0}
            canDown={i < categories.length - 1}
            busy={pending}
            onMove={(dir) => move(i, dir)}
          />
        </li>
      ))}
    </ol>
  )
}

/** Compact read-only row; "Edit" swaps in the form for just this category. */
export function CategoryListItem({
  category,
  position,
  canUp,
  canDown,
  busy,
  onMove,
}: {
  category: Category & { id: string }
  position: number
  canUp: boolean
  canDown: boolean
  busy: boolean
  onMove: (dir: -1 | 1) => void
}) {
  const [editing, setEditing] = useState(false)
  if (editing) {
    return (
      <div className="space-y-2 bg-muted/40 p-3">
        <CategoryRow category={category} onSaved={() => setEditing(false)} />
        <Button type="button" variant="ghost" className="h-10" onClick={() => setEditing(false)}>
          Cancel
        </Button>
      </div>
    )
  }
  const count = category.restaurants ?? 0
  return (
    <div className="flex items-center gap-3 px-3 py-3 sm:px-5">
      <span
        className="grid size-9 shrink-0 place-items-center rounded-xl bg-muted text-sm font-semibold tabular-nums"
        title="Position in the category picker"
      >
        <span className="sr-only">Position </span>
        {position}
      </span>
      <div className="min-w-0 flex-1">
        <p className={cn("truncate font-medium", !category.isActive && "text-muted-foreground")}>{category.name}</p>
        <p className="truncate text-xs text-muted-foreground">
          <span className="font-mono">{category.slug}</span> ·{" "}
          {count === 0 ? "No restaurants yet" : `Used by ${count} ${count === 1 ? "restaurant" : "restaurants"}`}
        </p>
      </div>
      <span
        className={cn(
          // Shown on phones too: grey text alone was the only sign of a hidden category there.
          "shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold",
          category.isActive ? "bg-brand-lime text-brand-black" : "bg-muted text-muted-foreground",
        )}
      >
        {category.isActive ? "Active" : "Hidden"}
      </span>
      <div className="flex shrink-0 items-center">
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          disabled={!canUp || busy}
          onClick={() => onMove(-1)}
          aria-label={`Move ${category.name} up`}
        >
          <ArrowUpIcon aria-hidden />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          disabled={!canDown || busy}
          onClick={() => onMove(1)}
          aria-label={`Move ${category.name} down`}
        >
          <ArrowDownIcon aria-hidden />
        </Button>
      </div>
      <Button
        type="button"
        variant="outline"
        className="h-11 bg-white"
        onClick={() => setEditing(true)}
        aria-label={`Edit ${category.name}`}
      >
        <PencilIcon aria-hidden /> <span className="hidden sm:inline">Edit</span>
      </Button>
    </div>
  )
}

export function CategoryRow({ category, onSaved }: { category: Category; onSaved?: () => void }) {
  const isNew = !category.id
  const [name, setName] = useState(category.name)
  const [slug, setSlug] = useState(category.slug)
  const [slugTouched, setSlugTouched] = useState(!isNew)
  const [isActive, setIsActive] = useState(category.isActive)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, startTransition] = useTransition()

  function save() {
    startTransition(async () => {
      // Position is managed with the up/down buttons; new categories go to the end.
      const result = await saveCategory({ id: category.id, name, slug, sortOrder: String(category.sortOrder), isActive })
      setErrors(result.ok ? {} : (result.fieldErrors ?? {}))
      if (result.ok) {
        toast.success(result.message ?? "Saved.")
        if (isNew) {
          setName("")
          setSlug("")
          setSlugTouched(false)
        }
        onSaved?.()
      } else toast.error(result.error)
    })
  }

  const prefix = category.id ?? "new"
  return (
    <Card>
      <CardContent className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto_auto]">
        <FormField id={`${prefix}-name`} label="Name" error={errors.name}>
          <Input
            id={`${prefix}-name`}
            value={name}
            placeholder={isNew ? "e.g. Bakery" : undefined}
            onChange={(e) => {
              setName(e.target.value)
              if (!slugTouched) setSlug(slugify(e.target.value))
            }}
            className="h-11"
          />
        </FormField>
        <FormField
          id={`${prefix}-slug`}
          label="Short code"
          error={errors.slug}
          hint={isNew ? "Filled in from the name. Can't be changed later." : "Can't be changed after creation."}
        >
          <Input
            id={`${prefix}-slug`}
            value={slug}
            disabled={!isNew}
            onChange={(e) => {
              setSlugTouched(true)
              setSlug(e.target.value)
            }}
            className="h-11 font-mono"
          />
        </FormField>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <Switch checked={isActive} onCheckedChange={setIsActive} aria-label={`${name || "New category"} active`} />
          <StableText value={isActive ? "Shown" : "Hidden"} options={["Shown", "Hidden"]} className="justify-items-start" />
        </label>
        <Button type="button" className="h-11" onClick={save} disabled={pending}>
          {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
          {isNew ? <PlusIcon aria-hidden /> : null}
          {isNew ? "Add category" : "Save"}
        </Button>
      </CardContent>
    </Card>
  )
}
type Plan = {
  id?: string
  slug: string
  name: string
  description: string | null
  price_minor: number
  price_yearly_minor: number | null
  billing_period: string
  limits: Record<string, number>
  features: string[]
  is_active: boolean
  sort_order: number
  subscriptions?: number
}

const LIMIT_LABELS: Record<(typeof PLAN_LIMIT_KEYS)[number] | V2PlanLimitKey, string> = {
  branches: "Branches",
  menu_items: "Menu items",
  access_points: "QR/NFC codes",
  team_members: "Team members",
  tables: "Table tags",
  broadcasts_per_month: "Broadcasts / month",
}

/** `v2Keys`: V2 limits whose feature is on; the others aren't shown and keep their stored value. */
export function PlanCard({ plan, v2Keys = [] }: { plan: Plan; v2Keys?: V2PlanLimitKey[] }) {
  const isNew = !plan.id
  const [billingPeriod, setBillingPeriod] = useState(plan.billing_period)
  const [isActive, setIsActive] = useState(plan.is_active)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, startTransition] = useTransition()
  const prefix = plan.id ?? "new-plan"

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await savePlan({
        id: plan.id,
        slug: String(formData.get("slug") ?? plan.slug),
        name: String(formData.get("name") ?? ""),
        description: String(formData.get("description") ?? ""),
        price: String(formData.get("price") ?? ""),
        priceYearly: String(formData.get("priceYearly") ?? ""),
        billingPeriod,
        limits: Object.fromEntries(PLAN_LIMIT_KEYS.map((k) => [k, String(formData.get(k) ?? "")])),
        v2Limits: Object.fromEntries(v2Keys.map((k) => [k, String(formData.get(k) ?? "")])),
        features: String(formData.get("features") ?? ""),
        isActive,
        sortOrder: String(formData.get("sortOrder") ?? "0"),
      })
      setErrors(result.ok ? {} : (result.fieldErrors ?? {}))
      if (result.ok) toast.success(result.message ?? "Saved.")
      else toast.error(result.error)
    })
  }

  return (
    <Card>
      <CardContent>
        <form action={onSubmit} className="space-y-4" noValidate>
          <div className="grid gap-3 sm:grid-cols-4">
            <FormField id={`${prefix}-name`} label="Name" error={errors.name}>
              <Input id={`${prefix}-name`} name="name" defaultValue={plan.name} className="h-11" />
            </FormField>
            <FormField id={`${prefix}-slug`} label="Slug" error={errors.slug}>
              <Input id={`${prefix}-slug`} name="slug" defaultValue={plan.slug} disabled={!isNew} className="h-11" />
            </FormField>
            <FormField id={`${prefix}-price`} label="Price / month (PKR)" error={errors.price}>
              <Input
                id={`${prefix}-price`}
                name="price"
                inputMode="decimal"
                defaultValue={minorToMajorInput(plan.price_minor)}
                className="h-11"
              />
            </FormField>
            <FormField id={`${prefix}-price-yearly`} label="Price / year (PKR)" error={errors.priceYearly}>
              <Input
                id={`${prefix}-price-yearly`}
                name="priceYearly"
                inputMode="decimal"
                placeholder="Optional"
                defaultValue={plan.price_yearly_minor != null ? minorToMajorInput(plan.price_yearly_minor) : ""}
                className="h-11"
              />
            </FormField>
          </div>
          <FormField id={`${prefix}-desc`} label="Description" error={errors.description}>
            <Input id={`${prefix}-desc`} name="description" defaultValue={plan.description ?? ""} className="h-11" />
          </FormField>
          <FormField id={`${prefix}-features`} label="Features (one per line)" error={errors.features}>
            <Textarea
              id={`${prefix}-features`}
              name="features"
              rows={4}
              defaultValue={plan.features.join("\n")}
              placeholder={"Digital menu\nQR & NFC codes\nPrivate guest feedback"}
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[...PLAN_LIMIT_KEYS, ...v2Keys].map((k) => (
              <FormField key={k} id={`${prefix}-${k}`} label={LIMIT_LABELS[k]} error={errors[`limits.${k}`]}>
                <Input
                  id={`${prefix}-${k}`}
                  name={k}
                  inputMode="numeric"
                  placeholder="Unlimited"
                  defaultValue={plan.limits[k] !== undefined ? String(plan.limits[k]) : ""}
                  className="h-11"
                />
              </FormField>
            ))}
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <FormField id={`${prefix}-period`} label="Billing">
              <Select value={billingPeriod} onValueChange={setBillingPeriod}>
                <SelectTrigger id={`${prefix}-period`} className="h-11 w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                  <SelectItem value="one_time">One-time</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <FormField id={`${prefix}-order`} label="Order">
              <Input
                id={`${prefix}-order`}
                name="sortOrder"
                inputMode="numeric"
                defaultValue={String(plan.sort_order)}
                className="h-11 w-24"
              />
            </FormField>
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <Switch checked={isActive} onCheckedChange={setIsActive} aria-label={`${plan.name || "New plan"} active`} />
              Active
            </label>
            <Button type="submit" className="ml-auto h-11" disabled={pending}>
              {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              {isNew ? "Add plan" : "Save plan"}
            </Button>
          </div>
          {!isNew && typeof plan.subscriptions === "number" ? (
            <p className="text-xs text-muted-foreground">{plan.subscriptions} subscriptions (all time)</p>
          ) : null}
        </form>
      </CardContent>
    </Card>
  )
}
