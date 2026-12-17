"use client"

import { useTransition } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { describedBy, FormField } from "@/components/form-field"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { SaveBar } from "@/features/restaurants/components/save-bar"
import { saveSocialLinks } from "../actions"
import { normalizeSocial, SOCIAL_LABELS, SOCIAL_PLATFORMS, type SocialPlatform } from "../schemas"

type Links = Record<SocialPlatform, string>

// WhatsApp, Instagram, Facebook and YouTube first (the icons under the name on the page), then
// TikTok: saving sends every platform and deletes any that's missing, so TikTok stays editable.
const ORDER: SocialPlatform[] = ["whatsapp", "instagram", "facebook", "youtube", "tiktok"]

const PLACEHOLDERS: Record<SocialPlatform, string> = {
  whatsapp: "0300 1234567",
  instagram: "@yourcafe or instagram.com/yourcafe",
  facebook: "facebook.com/yourcafe",
  youtube: "@yourcafe",
  tiktok: "@yourcafe",
}

const invalid = (platform: SocialPlatform) =>
  platform === "whatsapp"
    ? "Enter a WhatsApp number (e.g. 0300 1234567) or a wa.me link."
    : `Enter a ${SOCIAL_LABELS[platform]} link or @handle.`

/** What the server stores for an input: blank stays blank, a handle or number becomes a full link. */
const stored = (platform: SocialPlatform, value: string) => (value.trim() ? (normalizeSocial(platform, value) ?? value) : "")

/**
 * Profile → Socials tab (owner 2026-12-18): the links shown as icons under the restaurant's name.
 * Same save bar, dirty tracking and Discard as Details; saving refreshes the page, so the live
 * preview reloads. Stored in restaurant_social_links via saveSocialLinks (one transaction).
 */
export function SocialsForm({ restaurantId, initial }: { restaurantId: string; initial: Partial<Links> }) {
  const [pending, startTransition] = useTransition()
  const form = useForm<Links>({
    mode: "onBlur",
    defaultValues: Object.fromEntries(SOCIAL_PLATFORMS.map((p) => [p, initial[p] ?? ""])) as Links,
  })
  const { register, formState, handleSubmit, setError, reset } = form

  const onSubmit = handleSubmit(
    (links) => {
      startTransition(async () => {
        const result = await saveSocialLinks({ restaurantId, links })
        if (!result.ok) {
          for (const [field, message] of Object.entries(result.fieldErrors ?? {})) {
            setError(field as SocialPlatform, { message })
          }
          toast.error(result.error)
          return
        }
        // Show what was saved: "@yourcafe" becomes https://instagram.com/yourcafe.
        reset(Object.fromEntries(SOCIAL_PLATFORMS.map((p) => [p, stored(p, links[p])])) as Links)
        toast.success(result.message ?? "Saved.")
      })
    },
    () => toast.error("Check the highlighted links."),
  )

  return (
    <form onSubmit={onSubmit} className="w-full space-y-6" noValidate>
      <Card className="rise [--i:2]">
        <CardHeader>
          <CardTitle>Socials</CardTitle>
          <CardDescription>Links shown as icons on your page. Paste a link or an @handle; leave a field blank to hide its icon.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6 sm:grid-cols-2 [&>*]:min-w-0">
          {ORDER.map((platform) => {
            const id = `social-${platform}`
            const message = formState.errors[platform]?.message
            return (
              <FormField key={platform} id={id} label={SOCIAL_LABELS[platform]} error={message}>
                <Input
                  id={id}
                  type={platform === "whatsapp" ? "tel" : "text"}
                  inputMode={platform === "whatsapp" ? "tel" : "url"}
                  placeholder={PLACEHOLDERS[platform]}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className="h-11 bg-white"
                  aria-invalid={message ? true : undefined}
                  aria-describedby={describedBy(id, message)}
                  // Rendered in the server HTML too, so the field never looks empty before hydration.
                  defaultValue={formState.defaultValues?.[platform]}
                  {...register(platform, {
                    maxLength: { value: 2048, message: "That link is too long." },
                    validate: (value) => !value.trim() || normalizeSocial(platform, value) !== null || invalid(platform),
                  })}
                />
              </FormField>
            )
          })}
        </CardContent>
      </Card>

      <SaveBar dirty={formState.isDirty} pending={pending} onDiscard={() => reset()} />
    </form>
  )
}
