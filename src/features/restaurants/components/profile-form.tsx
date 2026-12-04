"use client"

import { useTransition } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { EyeOffIcon, GlobeIcon, Loader2Icon, StarIcon } from "lucide-react"
import { toast } from "sonner"
import { notifyPreviewSaved, usePreviewDirty } from "@/components/dashboard/preview-events"
import { cn } from "cn"
import { describedBy, FormField } from "@/components/form-field"
import { BrandImages } from "./brand-images"
import { Button } from "@/components/ui/button"
import { SwapLabel } from "@/components/ui/swap-label"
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
  usePreviewDirty("profile", formState.isDirty)

  const onSubmit = handleSubmit(() => {
    startTransition(async () => {
      const result = await updateRestaurantProfile(form.getValues())
      if (result.ok) {
        toast.success(result.message ?? "Saved.")
        form.reset(form.getValues())
        notifyPreviewSaved()
      } else {
        for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
          setError(field as keyof RestaurantProfileInput, { message })
        }
        toast.error(result.error)
      }
    })
  })

  const text = (
    name: keyof RestaurantProfileInput,
    label: string,
    opts: {
      hint?: string
      type?: string
      inputMode?: "tel" | "email" | "url"
      autoComplete?: string
      placeholder?: string
    } = {},
  ) => (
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

  const published = useWatch({ control, name: "isPublished" })
  const [name, logoUrl, coverUrl] = useWatch({ control, name: ["name", "logoUrl", "coverUrl"] })
  const description = useWatch({ control, name: "description" }) ?? ""
  const slugHint =
    "Lowercase letters, numbers and hyphens. Changing it changes your page link; printed QR and NFC codes keep working."

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      <Controller
        control={control}
        name="isPublished"
        render={({ field }) => (
          <label
            className={cn(
              "rise flex cursor-pointer items-center gap-4 rounded-2xl px-4 py-4 shadow-[0_1px_2px_rgb(0_0_0/0.04)] ring-1 transition-colors sm:px-6 sm:py-5 [--i:1]",
              field.value ? "bg-brand-lime/35 ring-brand-lime-strong/40" : "bg-white ring-black/[0.05]",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "grid size-11 shrink-0 place-items-center rounded-xl",
                field.value ? "bg-brand-black text-brand-lime" : "bg-muted text-muted-foreground",
              )}
            >
              {field.value ? <GlobeIcon className="size-5" /> : <EyeOffIcon className="size-5" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">Publish profile</span>
              <span className="block text-sm text-muted-foreground">
                {!canPublishNow
                  ? "Your page goes live once Mooko approves your restaurant."
                  : field.value
                    ? "On: anyone with your QR code or link can see your page."
                    : "Off: guests can't see your page. Turn on and save to go live."}
              </span>
            </span>
            <Switch checked={field.value} onCheckedChange={field.onChange} aria-label="Publish profile" />
          </label>
        )}
      />

      <Card className="rise [--i:2]">
        <CardHeader>
          <CardTitle>Brand</CardTitle>
          <CardDescription>How guests recognise you. Your logo and cover sit at the top of your page.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <BrandImages
            restaurantId={defaults.restaurantId}
            name={name ?? ""}
            logo={logoUrl || null}
            cover={coverUrl || null}
            onLogo={(url) => form.setValue("logoUrl", url ?? "", { shouldDirty: true })}
            onCover={(url) => form.setValue("coverUrl", url ?? "", { shouldDirty: true })}
          />
          <FormField id="slug" label="Web address" hint={slugHint} error={err("slug")}>
            {/* The whole 44px box focuses the input (tap target); FormField's Label stays the accessible name. */}
            <label
              className={cn(
                "flex h-11 items-center overflow-hidden rounded-md border bg-white shadow-xs focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50",
                err("slug") && "border-destructive",
              )}
            >
              <span className="shrink-0 border-r bg-muted px-3 py-3 text-sm text-muted-foreground">mooko.app/b/</span>
              <input
                id="slug"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                className="h-full min-w-0 flex-1 bg-transparent px-3 text-base outline-none"
                aria-invalid={err("slug") ? true : undefined}
                aria-describedby={describedBy("slug", err("slug"), slugHint)}
                {...register("slug")}
              />
            </label>
          </FormField>
          <div className="grid gap-6 sm:grid-cols-2">
            {text("name", "Restaurant name", { autoComplete: "organization" })}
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
          </div>
          <FormField id="description" label="Description" error={err("description")}>
            <Textarea
              id="description"
              rows={4}
              className="min-h-28 bg-white"
              placeholder="What makes your place special? e.g. Wood-fired pizza and fresh coffee in the heart of Gulberg."
              aria-invalid={err("description") ? true : undefined}
              aria-describedby="description-count"
              {...register("description")}
            />
          </FormField>
          <p
            id="description-count"
            className={cn(
              "-mt-4 text-right text-xs tabular-nums",
              description.length > 1000 ? "text-destructive" : "text-muted-foreground",
            )}
          >
            {description.length.toLocaleString("en")}/1,000
          </p>
        </CardContent>
      </Card>

      <Card className="rise [--i:3]">
        <CardHeader>
          <CardTitle>Contact</CardTitle>
          <CardDescription>Shown as tap-to-call, email and website buttons.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6 sm:grid-cols-2">
          {text("phone", "Phone", {
            type: "tel",
            inputMode: "tel",
            autoComplete: "tel",
            placeholder: "0300 1234567",
          })}
          {text("email", "Email", {
            type: "email",
            inputMode: "email",
            autoComplete: "email",
            placeholder: "hello@yourcafe.pk",
          })}
          <div className="sm:col-span-2">
            {text("website", "Website", {
              type: "url",
              inputMode: "url",
              placeholder: "https://",
            })}
          </div>
        </CardContent>
      </Card>

      <Card className="rise [--i:4]">
        <CardHeader>
          <CardTitle>Location</CardTitle>
          <CardDescription>Helps guests find you, with a Directions button.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6 sm:grid-cols-2">
          {text("city", "City", {
            autoComplete: "address-level2",
            placeholder: "Lahore",
          })}
          {text("address", "Address", {
            autoComplete: "street-address",
            placeholder: "Street, area",
          })}
          <div className="sm:col-span-2">
            {text("googleMapsUrl", "Google Maps link", {
              type: "url",
              inputMode: "url",
              placeholder: "https://maps.app.goo.gl/…",
              hint: "Google Maps → your place → Share → copy link.",
            })}
          </div>
        </CardContent>
      </Card>

      <Card className="rise [--i:5]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <StarIcon className="size-4 fill-amber-400 stroke-amber-500" aria-hidden /> Google reviews
          </CardTitle>
          <CardDescription>Guests get a button to leave you a Google review.</CardDescription>
        </CardHeader>
        <CardContent>
          {text("googleReviewUrl", "Google review link", {
            type: "url",
            inputMode: "url",
            placeholder: "https://g.page/r/…/review",
            hint: "Google Business Profile → Ask for reviews → copy the link.",
          })}
        </CardContent>
      </Card>

      <div
        className={cn(
          // Below md, sit just above the fixed tab bar (3.5rem + its safe-area padding + border).
          "sticky bottom-[calc(3.5rem+max(0.25rem,env(safe-area-inset-bottom))+1px)] z-10 -mx-4 flex items-center gap-3 border-t border-brand-lime-strong/40 bg-brand-lime px-4 py-3 text-brand-black",
          "md:bottom-4 md:mx-0 md:rounded-2xl md:border-0 md:px-6 md:shadow-[0_8px_30px_rgb(0_0_0/0.12)] md:ring-1 md:ring-brand-lime-strong/40",
        )}
      >
        <p className="hidden min-w-0 flex-1 text-sm sm:block" aria-live="polite">
          {formState.isDirty ? (
            <span className="font-medium">You have unsaved changes</span>
          ) : (
            <span className="text-brand-black/70">
              All changes saved
              {published && canPublishNow ? " · your page is live" : ""}
            </span>
          )}
        </p>
        {formState.isDirty ? (
          <Button type="button" variant="ghost" className="min-h-12" disabled={pending} onClick={() => form.reset()}>
            Discard
          </Button>
        ) : null}
        <Button type="submit" size="lg" className="min-h-12 flex-1 sm:flex-none" disabled={pending || !formState.isDirty}>
          <SwapLabel
            swapped={pending}
            base="Save changes"
            alt={
              <>
                <Loader2Icon className="animate-spin" aria-hidden />
                Saving…
              </>
            }
          />
        </Button>
      </div>
    </form>
  )
}
