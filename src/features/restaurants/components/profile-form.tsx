"use client"

import { useTransition } from "react"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { describedBy, FormField } from "@/components/form-field"
import { ImageUpload } from "@/components/image-upload"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import type { z } from "zod"
import { updateRestaurantProfile } from "../actions"
import { restaurantProfileSchema, type RestaurantProfileInput } from "../schemas"

type Output = z.output<typeof restaurantProfileSchema>

export function ProfileForm({
  defaults,
  categories,
  canPublishNow,
}: {
  defaults: RestaurantProfileInput
  categories: { id: string; name: string }[]
  /** Approved restaurants go live as soon as they are published. */
  canPublishNow: boolean
}) {
  const [pending, startTransition] = useTransition()
  const form = useForm<RestaurantProfileInput, unknown, Output>({
    resolver: zodResolver(restaurantProfileSchema),
    defaultValues: defaults,
    mode: "onBlur",
  })
  const { register, control, formState, setError, handleSubmit } = form
  const err = (name: keyof RestaurantProfileInput) => formState.errors[name]?.message

  const onSubmit = handleSubmit(() => {
    startTransition(async () => {
      const result = await updateRestaurantProfile(form.getValues())
      if (result.ok) {
        toast.success(result.message ?? "Saved.")
        form.reset(form.getValues())
      } else {
        for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
          setError(field as keyof RestaurantProfileInput, { message })
        }
        toast.error(result.error)
      }
    })
  })

  const text = (name: keyof RestaurantProfileInput, label: string, opts: { hint?: string; type?: string; inputMode?: "tel" | "email" | "url"; autoComplete?: string; placeholder?: string } = {}) => (
    <FormField id={name} label={label} hint={opts.hint} error={err(name)}>
      <Input
        id={name}
        type={opts.type ?? "text"}
        inputMode={opts.inputMode}
        autoComplete={opts.autoComplete ?? "off"}
        placeholder={opts.placeholder}
        className="h-11 bg-white"
        aria-invalid={err(name) ? true : undefined}
        aria-describedby={describedBy(name, err(name), opts.hint)}
        {...register(name)}
      />
    </FormField>
  )

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      <Card>
        <CardHeader>
          <CardTitle>Brand</CardTitle>
          <CardDescription>How guests recognise you.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <Controller
            control={control}
            name="logoUrl"
            render={({ field }) => (
              <ImageUpload
                restaurantId={defaults.restaurantId}
                kind="logo"
                label="Logo"
                value={field.value || null}
                onChange={(url) => field.onChange(url ?? "")}
              />
            )}
          />
          <Controller
            control={control}
            name="coverUrl"
            render={({ field }) => (
              <ImageUpload
                restaurantId={defaults.restaurantId}
                kind="cover"
                label="Cover photo"
                aspect="wide"
                value={field.value || null}
                onChange={(url) => field.onChange(url ?? "")}
              />
            )}
          />
          {text("name", "Restaurant name", { autoComplete: "organization" })}
          {text("slug", "Web address", { hint: "mooko.app/b/your-address — lowercase letters, numbers and hyphens." })}
          <FormField id="categoryId" label="Category" error={err("categoryId")}>
            <Controller
              control={control}
              name="categoryId"
              render={({ field }) => (
                <Select value={field.value || undefined} onValueChange={field.onChange}>
                  <SelectTrigger id="categoryId" className="h-11 w-full bg-white">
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
              )}
            />
          </FormField>
          <FormField id="description" label="Description" hint="Up to 1,000 characters." error={err("description")}>
            <Textarea
              id="description"
              rows={4}
              className="bg-white"
              aria-invalid={err("description") ? true : undefined}
              {...register("description")}
            />
          </FormField>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Contact & location</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-6 sm:grid-cols-2">
          {text("phone", "Phone", { type: "tel", inputMode: "tel", autoComplete: "tel", placeholder: "0300 1234567" })}
          {text("email", "Email", { type: "email", inputMode: "email", autoComplete: "email" })}
          {text("website", "Website", { type: "url", inputMode: "url", placeholder: "https://" })}
          {text("city", "City", { autoComplete: "address-level2" })}
          <div className="sm:col-span-2">{text("address", "Address", { autoComplete: "street-address" })}</div>
          <div className="sm:col-span-2">
            {text("googleMapsUrl", "Google Maps link", { type: "url", inputMode: "url", placeholder: "https://maps.app.goo.gl/…" })}
          </div>
          <div className="sm:col-span-2">
            {text("googleReviewUrl", "Google review link", {
              type: "url",
              inputMode: "url",
              placeholder: "https://g.page/r/…/review",
              hint: "Google Business Profile → Ask for reviews → copy the link.",
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Visibility</CardTitle>
        </CardHeader>
        <CardContent>
          <Controller
            control={control}
            name="isPublished"
            render={({ field }) => (
              <label className="flex cursor-pointer items-start justify-between gap-4">
                <span>
                  <span className="block font-medium">Publish profile</span>
                  <span className="block text-sm text-muted-foreground">
                    {canPublishNow
                      ? "When on, anyone with your QR code or link can see your page."
                      : "Your page goes live once Mooko approves your restaurant."}
                  </span>
                </span>
                <Switch checked={field.value} onCheckedChange={field.onChange} aria-label="Publish profile" />
              </label>
            )}
          />
        </CardContent>
      </Card>

      <div className="safe-pb sticky bottom-0 -mx-4 border-t bg-background/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
        <Button type="submit" size="lg" className="h-12 w-full sm:w-auto" disabled={pending || !formState.isDirty}>
          {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
          {pending ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  )
}
