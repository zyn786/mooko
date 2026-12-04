"use client"

import { useState, useTransition } from "react"
import { Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { notifyPreviewSaved, usePreviewDirty } from "@/components/dashboard/preview-events"
import { describedBy, FormField } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { saveSocialLinks } from "../actions"
import { SOCIAL_LABELS, SOCIAL_PLATFORMS, type SocialPlatform } from "../schemas"

const PLACEHOLDERS: Record<SocialPlatform, string> = {
  instagram: "@yourcafe or https://instagram.com/yourcafe",
  facebook: "https://facebook.com/yourcafe",
  tiktok: "@yourcafe",
  whatsapp: "0300 1234567",
  youtube: "@yourcafe",
}

export function SocialsForm({
  restaurantId,
  initial,
}: {
  restaurantId: string
  initial: Partial<Record<SocialPlatform, string>>
}) {
  const [values, setValues] = useState<Record<SocialPlatform, string>>(
    () => Object.fromEntries(SOCIAL_PLATFORMS.map((p) => [p, initial[p] ?? ""])) as Record<SocialPlatform, string>,
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  usePreviewDirty(
    "socials",
    SOCIAL_PLATFORMS.some((p) => (values[p] ?? "") !== (initial[p] ?? "")),
  )
  const [pending, startTransition] = useTransition()

  function save() {
    startTransition(async () => {
      const result = await saveSocialLinks({ restaurantId, links: values })
      setErrors(result.ok ? {} : (result.fieldErrors ?? {}))
      if (result.ok) {
        toast.success(result.message ?? "Saved.")
        notifyPreviewSaved()
      } else toast.error(result.error)
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Social links</CardTitle>
        <CardDescription>Paste a link or an @handle. Leave blank to hide.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          {SOCIAL_PLATFORMS.map((platform) => {
            const id = `social-${platform}`
            return (
              <FormField key={platform} id={id} label={SOCIAL_LABELS[platform]} error={errors[platform]}>
                <Input
                  id={id}
                  value={values[platform]}
                  onChange={(e) => setValues((v) => ({ ...v, [platform]: e.target.value }))}
                  placeholder={PLACEHOLDERS[platform]}
                  inputMode={platform === "whatsapp" ? "tel" : "url"}
                  autoComplete="off"
                  autoCapitalize="none"
                  className="h-11 bg-white"
                  aria-invalid={errors[platform] ? true : undefined}
                  aria-describedby={describedBy(id, errors[platform])}
                />
              </FormField>
            )
          })}
        </div>
        <Button type="button" className="min-h-11" onClick={save} disabled={pending}>
          {pending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
          Save links
        </Button>
      </CardContent>
    </Card>
  )
}
