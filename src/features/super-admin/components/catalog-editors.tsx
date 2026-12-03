"use client"

import { useState, useTransition } from "react"
import { Loader2Icon, PlusIcon } from "lucide-react"
import { toast } from "sonner"
import { FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { minorToMajorInput } from "@/lib/money"
import { savePlan, saveCategory } from "../actions"
import { PLAN_LIMIT_KEYS } from "../schemas"

type Category = { id?: string; slug: string; name: string; sortOrder: number; isActive: boolean; restaurants?: number }

export function CategoryRow({ category }: { category: Category }) {
  const isNew = !category.id
  const [name, setName] = useState(category.name)
  const [slug, setSlug] = useState(category.slug)
  const [sortOrder, setSortOrder] = useState(String(category.sortOrder))
  const [isActive, setIsActive] = useState(category.isActive)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, startTransition] = useTransition()

  function save() {
    startTransition(async () => {
      const result = await saveCategory({ id: category.id, name, slug, sortOrder, isActive })
      setErrors(result.ok ? {} : (result.fieldErrors ?? {}))
      if (result.ok) {
        toast.success(result.message ?? "Saved.")
        if (isNew) {
          setName("")
          setSlug("")
        }
      } else toast.error(result.error)
    })
  }

  const prefix = category.id ?? "new"
  return (
    <Card>
      <CardContent className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_6rem_auto_auto]">
        <FormField id={`${prefix}-name`} label="Name" error={errors.name}>
          <Input id={`${prefix}-name`} value={name} onChange={(e) => setName(e.target.value)} className="h-11" />
        </FormField>
        <FormField id={`${prefix}-slug`} label="Slug" error={errors.slug} hint={isNew ? undefined : "Fixed after creation"}>
          <Input id={`${prefix}-slug`} value={slug} disabled={!isNew} onChange={(e) => setSlug(e.target.value)} className="h-11" />
        </FormField>
        <FormField id={`${prefix}-order`} label="Order" error={errors.sortOrder}>
          <Input id={`${prefix}-order`} inputMode="numeric" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className="h-11" />
        </FormField>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <Switch checked={isActive} onCheckedChange={setIsActive} aria-label={`${name || "New category"} active`} />
          Active
        </label>
        <Button type="button" className="h-11" onClick={save} disabled={pending}>
          {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : isNew ? <PlusIcon aria-hidden /> : null}
          {isNew ? "Add" : "Save"}
        </Button>
        {!isNew && typeof category.restaurants === "number" ? (
          <p className="text-xs text-muted-foreground sm:col-span-5">{category.restaurants} restaurants</p>
        ) : null}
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

const LIMIT_LABELS: Record<(typeof PLAN_LIMIT_KEYS)[number], string> = {
  branches: "Branches",
  menu_items: "Menu items",
  access_points: "QR/NFC codes",
  team_members: "Team members",
}

export function PlanCard({ plan }: { plan: Plan }) {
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
              <Input id={`${prefix}-price`} name="price" inputMode="decimal" defaultValue={minorToMajorInput(plan.price_minor)} className="h-11" />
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
            {PLAN_LIMIT_KEYS.map((k) => (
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
                <SelectTrigger id={`${prefix}-period`} className="h-11 w-36"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                  <SelectItem value="one_time">One-time</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <FormField id={`${prefix}-order`} label="Order">
              <Input id={`${prefix}-order`} name="sortOrder" inputMode="numeric" defaultValue={String(plan.sort_order)} className="h-11 w-24" />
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
