"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { CheckIcon, CopyIcon, Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { describedBy, FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { StableText } from "@/components/ui/stable-text"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { slugify } from "@/features/restaurants/slug"
import { createRestaurant } from "../actions"

export function CreateRestaurantForm({ categories }: { categories: { id: string; name: string }[] }) {
  const [pending, startTransition] = useTransition()
  const [name, setName] = useState("")
  const [slug, setSlug] = useState("")
  const [slugEdited, setSlugEdited] = useState(false)
  const [categoryId, setCategoryId] = useState("")
  const [approve, setApprove] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [done, setDone] = useState<{ name: string; emailed: boolean; loginUrl: string } | null>(null)
  const [copied, setCopied] = useState(false)

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await createRestaurant({
        name,
        slug,
        categoryId,
        ownerEmail: String(formData.get("ownerEmail") ?? ""),
        ownerName: String(formData.get("ownerName") ?? ""),
        phone: String(formData.get("phone") ?? ""),
        city: String(formData.get("city") ?? ""),
        address: String(formData.get("address") ?? ""),
        approve,
      })
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {})
        toast.error(result.error)
        return
      }
      toast.success(result.message ?? "Created.")
      setDone({ name, emailed: result.data?.emailed ?? false, loginUrl: result.data?.loginUrl ?? "" })
    })
  }

  if (done) {
    return (
      <Card>
        <CardContent className="space-y-4">
          <p className="font-heading text-lg font-semibold">{done.name} created</p>
          {done.emailed ? (
            <p className="text-muted-foreground">The owner has been emailed an invitation.</p>
          ) : (
            <>
              <p className="text-muted-foreground">
                Email delivery isn&apos;t configured, so no email was sent. Share this sign-in link with the owner — they must use
                the invited email address:
              </p>
              <div className="flex gap-2">
                <Input readOnly value={done.loginUrl} className="h-11" aria-label="Sign-in link" />
                <Button
                  type="button"
                  variant="outline"
                  className="h-11"
                  onClick={async () => {
                    await navigator.clipboard.writeText(done.loginUrl)
                    setCopied(true)
                  }}
                >
                  {copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
                  <StableText value={copied ? "Copied" : "Copy"} options={["Copy", "Copied"]} />
                </Button>
              </div>
            </>
          )}
          <Button asChild className="h-11">
            <Link href="/super-admin/restaurants">Back to restaurants</Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <form action={onSubmit} noValidate>
      <Card>
        <CardContent className="space-y-5">
          <FormField id="name" label="Restaurant name" error={errors.name}>
            <Input
              id="name"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (!slugEdited) setSlug(slugify(e.target.value))
              }}
              required
              className="h-11"
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={describedBy("name", errors.name)}
            />
          </FormField>
          <FormField id="slug" label="Web address" hint={`mooko.app/b/${slug || "…"}`} error={errors.slug}>
            <Input
              id="slug"
              value={slug}
              onChange={(e) => {
                setSlugEdited(true)
                setSlug(e.target.value.toLowerCase())
              }}
              required
              className="h-11"
              aria-invalid={errors.slug ? true : undefined}
              aria-describedby={describedBy("slug", errors.slug, true)}
            />
          </FormField>
          <FormField id="categoryId" label="Category" error={errors.categoryId}>
            <Select value={categoryId || undefined} onValueChange={setCategoryId}>
              <SelectTrigger id="categoryId" className="h-11 w-full">
                <SelectValue placeholder="Choose a category" />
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
          <fieldset className="grid gap-5 border-t pt-5 sm:grid-cols-2">
            <legend className="mb-1 text-sm font-semibold">
              Contact & location <span className="font-normal text-muted-foreground">(optional, also set on the main branch)</span>
            </legend>
            <FormField id="phone" label="Phone" error={errors.phone}>
              <Input
                id="phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="off"
                placeholder="0300 1234567"
                className="h-11"
                aria-invalid={errors.phone ? true : undefined}
                aria-describedby={describedBy("phone", errors.phone)}
              />
            </FormField>
            <FormField id="city" label="City" error={errors.city}>
              <Input id="city" name="city" autoComplete="off" placeholder="Lahore" className="h-11" />
            </FormField>
            <FormField id="address" label="Address" error={errors.address} className="sm:col-span-2">
              <Input id="address" name="address" autoComplete="off" className="h-11" />
            </FormField>
          </fieldset>
          <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border px-4 py-3">
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">Approve now</span>
              <span className="block text-xs text-muted-foreground">
                {approve
                  ? "Starts approved. Its page goes live once the owner publishes it."
                  : "Starts pending. Approve it later from its page."}
              </span>
            </span>
            <Switch checked={approve} onCheckedChange={setApprove} aria-label="Approve now" />
          </label>
          <div className="grid gap-5 border-t pt-5 sm:grid-cols-2">
            <FormField id="ownerEmail" label="Owner email" error={errors.ownerEmail}>
              <Input
                id="ownerEmail"
                name="ownerEmail"
                type="email"
                inputMode="email"
                autoComplete="off"
                required
                className="h-11"
                aria-invalid={errors.ownerEmail ? true : undefined}
              />
            </FormField>
            <FormField id="ownerName" label="Owner name (optional)" error={errors.ownerName}>
              <Input id="ownerName" name="ownerName" autoComplete="off" className="h-11" />
            </FormField>
          </div>
          <Button type="submit" size="lg" className="h-12 w-full sm:w-auto" disabled={pending}>
            {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            Create restaurant & invite owner
          </Button>
        </CardContent>
      </Card>
    </form>
  )
}
