import { z } from "zod"

/** Icons the admin can pick. Keys are stored in the DB; see ./icons.ts for the mapping. */
export const LINK_ICON_KEYS = ["receipt", "sparkles", "login", "globe", "phone", "map", "calendar", "info", "star"] as const
export const FEATURE_ICON_KEYS = ["menu", "wifi", "feedback", "qr", "star", "clock", "map", "sparkles"] as const
export const MAX_LINKS = 8
export const MAX_FEATURES = 6

/** Same-site path ("/pricing", "/#contact") or an https / mailto / tel link. Never javascript: or //host. */
const hrefSchema = z
  .string()
  .trim()
  .min(1, "Add a link.")
  .max(300)
  .refine(
    (v) => (v.startsWith("/") && !v.startsWith("//")) || /^https:\/\/[^\s]+$/i.test(v) || /^(mailto|tel):[^\s]+$/i.test(v),
    "Use a page like /pricing, or a full https:// link.",
  )

export const brandLinkSchema = z.object({
  label: z.string().trim().min(2, "Add a label.").max(40, "Keep it under 40 characters."),
  hint: z.string().trim().max(60, "Keep it under 60 characters."),
  href: hrefSchema,
  icon: z.enum(LINK_ICON_KEYS),
})

export const brandFeatureSchema = z.object({
  title: z.string().trim().min(2, "Add a title.").max(40, "Keep it under 40 characters."),
  body: z.string().trim().max(120, "Keep it under 120 characters."),
  icon: z.enum(FEATURE_ICON_KEYS),
})

export const brandPageSchema = z.object({
  subtitle: z.string().trim().max(80, "Keep it under 80 characters."),
  intro: z.string().trim().max(300, "Keep it under 300 characters."),
  ctaLabel: z.string().trim().min(2, "Add the button text.").max(40, "Keep it under 40 characters."),
  ctaNote: z.string().trim().max(80, "Keep it under 80 characters."),
  showWhatsapp: z.boolean(),
  showEmail: z.boolean(),
  links: z.array(brandLinkSchema).max(MAX_LINKS, `Up to ${MAX_LINKS} links.`),
  featuresTitle: z.string().trim().max(60, "Keep it under 60 characters."),
  features: z.array(brandFeatureSchema).max(MAX_FEATURES, `Up to ${MAX_FEATURES} features.`),
  founder: z.object({
    name: z.string().trim().max(60, "Keep it under 60 characters."),
    role: z.string().trim().max(60, "Keep it under 60 characters."),
    bio: z.string().trim().max(400, "Keep it under 400 characters."),
    photoUrl: z.string().trim().max(500).nullable(),
    linkUrl: z
      .string()
      .trim()
      .max(300)
      .transform((v) => v || null)
      .refine((v) => v === null || /^https:\/\/[^\s]+$/i.test(v), "Use a full https:// link.")
      .nullable(),
  }),
})

export type BrandLink = z.infer<typeof brandLinkSchema>
export type BrandFeature = z.infer<typeof brandFeatureSchema>
export type BrandPage = z.infer<typeof brandPageSchema>
