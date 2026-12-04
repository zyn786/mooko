"use client"

import { useActionState, useState } from "react"
import { Loader2Icon } from "lucide-react"
import { describedBy, FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { FormError } from "@/components/ui/form-error"
import { Input } from "@/components/ui/input"
import { slugify } from "@/features/restaurants/slug"
import { registerRestaurant, type RegisterState } from "../actions"

const initial: RegisterState = { error: null }
const SELECT =
  "h-12 w-full rounded-md border border-input bg-white px-3 text-base shadow-xs focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"

export function RestaurantSignupForm({ categories }: { categories: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(registerRestaurant, initial)
  const v = state.values ?? {}
  const e = state.fieldErrors ?? {}

  return (
    <form key={JSON.stringify(v)} action={action} className="space-y-5" noValidate>
      <NameAndSlug defaults={{ name: v.name ?? "", slug: v.slug ?? "" }} errors={e} />

      <FormField id="categoryId" label="Type of business (optional)" error={e.categoryId}>
        <select id="categoryId" name="categoryId" defaultValue={v.categoryId ?? ""} className={SELECT}>
          <option value="">Choose one</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </FormField>

      <div className="grid gap-5 sm:grid-cols-2">
        <FormField id="city" label="City" error={e.city}>
          <Input
            id="city"
            name="city"
            autoComplete="address-level2"
            defaultValue={v.city}
            placeholder="Lahore"
            className="h-12 bg-white"
            aria-invalid={e.city ? true : undefined}
            aria-describedby={describedBy("city", e.city)}
          />
        </FormField>
        <FormField id="phone" label="Phone (optional)" error={e.phone}>
          <Input
            id="phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            defaultValue={v.phone}
            placeholder="0300 1234567"
            className="h-12 bg-white"
            aria-invalid={e.phone ? true : undefined}
            aria-describedby={describedBy("phone", e.phone)}
          />
        </FormField>
      </div>

      <FormField id="address" label="Address (optional)" error={e.address}>
        <Input
          id="address"
          name="address"
          autoComplete="street-address"
          defaultValue={v.address}
          className="h-12 bg-white"
          aria-invalid={e.address ? true : undefined}
        />
      </FormField>

      <FormError message={state.error && !Object.keys(e).length ? state.error : null} />
      <Button type="submit" size="lg" className="min-h-12 w-full text-base" disabled={pending}>
        {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
        {pending ? "Creating…" : "Create my restaurant"}
      </Button>
    </form>
  )
}

/** Web address follows the name until the person edits it themselves. */
function NameAndSlug({ defaults, errors }: { defaults: { name: string; slug: string }; errors: Record<string, string> }) {
  const [name, setName] = useState(defaults.name)
  const [slug, setSlug] = useState(defaults.slug)
  const [touched, setTouched] = useState(Boolean(defaults.slug))
  const shown = touched ? slug : slugify(name)

  return (
    <>
      <FormField id="name" label="Restaurant name" error={errors.name}>
        <Input
          id="name"
          name="name"
          value={name}
          onChange={(ev) => setName(ev.target.value)}
          autoComplete="organization"
          placeholder="Cafe Baklava"
          className="h-12 bg-white"
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={describedBy("name", errors.name)}
        />
      </FormField>
      <FormField id="slug" label="Web address" error={errors.slug} hint={`mooko.app/b/${shown || "your-restaurant"}`}>
        <Input
          id="slug"
          name="slug"
          value={shown}
          onChange={(ev) => {
            setTouched(true)
            setSlug(ev.target.value.toLowerCase())
          }}
          autoCapitalize="none"
          spellCheck={false}
          className="h-12 bg-white font-mono"
          aria-invalid={errors.slug ? true : undefined}
          aria-describedby={describedBy("slug", errors.slug)}
        />
      </FormField>
    </>
  )
}
