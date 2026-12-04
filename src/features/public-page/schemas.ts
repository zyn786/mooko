import { z } from "zod"
import { normalizePhone } from "@/lib/phone"
import { isHttpsUrl } from "@/lib/validation"
import { openingHoursSchema } from "./hours"

export const SOCIAL_PLATFORMS = ["instagram", "facebook", "tiktok", "whatsapp", "youtube"] as const
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number]

export const SOCIAL_LABELS: Record<SocialPlatform, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  whatsapp: "WhatsApp",
  youtube: "YouTube",
}

const SOCIAL_HOSTS: Record<Exclude<SocialPlatform, "whatsapp">, { hosts: string[]; base: string }> = {
  instagram: { hosts: ["instagram.com"], base: "https://instagram.com/" },
  facebook: { hosts: ["facebook.com", "fb.com", "fb.me"], base: "https://facebook.com/" },
  tiktok: { hosts: ["tiktok.com"], base: "https://tiktok.com/@" },
  youtube: { hosts: ["youtube.com", "youtu.be"], base: "https://youtube.com/@" },
}

/**
 * Accepts a profile URL, an @handle, or (WhatsApp) a phone number, and returns a
 * canonical https URL on the platform's own domain. Returns null if invalid.
 */
export function normalizeSocial(platform: SocialPlatform, input: string): string | null {
  const value = input.trim()
  if (!value) return null
  if (platform === "whatsapp") {
    if (isHttpsUrl(value)) {
      const host = new URL(value).hostname.replace(/^www\./, "")
      return host === "wa.me" || host === "whatsapp.com" || host.endsWith(".whatsapp.com") ? value : null
    }
    const phone = normalizePhone(value)
    return phone ? `https://wa.me/${phone.slice(1)}` : null
  }
  const { hosts, base } = SOCIAL_HOSTS[platform]
  if (isHttpsUrl(value)) {
    const host = new URL(value).hostname.replace(/^(www|m)\./, "")
    return hosts.some((h) => host === h || host.endsWith(`.${h}`)) ? value : null
  }
  const handle = value.replace(/^@/, "")
  return /^[A-Za-z0-9._-]{1,60}$/.test(handle) ? `${base}${handle}` : null
}

export const socialLinksSchema = z.object({
  restaurantId: z.uuid(),
  links: z.record(z.enum(SOCIAL_PLATFORMS), z.string().max(2048)),
})

export const SECTION_KEYS = [
  "menu",
  "hours",
  "contact",
  "wifi",
  "rating",
  "reviews",
  "feedback",
  "socials",
  "branches",
  "game",
] as const
export type SectionKey = (typeof SECTION_KEYS)[number]

export const SECTION_LABELS: Record<SectionKey, { label: string; hint: string }> = {
  menu: { label: "Digital menu", hint: "The Menu button and your menu page." },
  hours: { label: "Opening hours", hint: "Weekly hours and an open/closed badge." },
  game: { label: "Mini game", hint: "Guests swipe right on your page to play Stack while they wait." },
  rating: {
    label: "Guest rating",
    hint: "Average stars from Mooko feedback (last 12 months), shown once you have 5 ratings. Comments stay private.",
  },
  contact: { label: "Contact & directions", hint: "Call, website, address and map buttons." },
  wifi: { label: "Wi-Fi", hint: "Guests can reveal your Wi-Fi password." },
  reviews: { label: "Google review button", hint: "Sends guests to your Google review page." },
  feedback: { label: "Private feedback", hint: "Guests can send you private feedback and ratings." },
  socials: { label: "Social links", hint: "Instagram, Facebook, TikTok and more." },
  branches: { label: "Other branches", hint: "List your other locations." },
}

export type SectionVisibility = Record<SectionKey, boolean>

/** Missing keys default to visible. */
export function parseSections(value: unknown): SectionVisibility {
  const raw = value && typeof value === "object" ? (value as Record<string, unknown>) : {}
  return Object.fromEntries(SECTION_KEYS.map((k) => [k, raw[k] !== false])) as SectionVisibility
}

export const sectionsSchema = z.object({
  restaurantId: z.uuid(),
  sections: z.object(Object.fromEntries(SECTION_KEYS.map((k) => [k, z.boolean()])) as Record<SectionKey, z.ZodBoolean>),
})

export const hoursFormSchema = z.object({
  restaurantId: z.uuid(),
  hours: openingHoursSchema,
})

export const wifiSchema = z
  .object({
    restaurantId: z.uuid(),
    ssid: z.string().trim().min(1, "Network name is required.").max(32, "Network names are at most 32 characters."),
    /** Empty = keep the current password. */
    password: z.string().max(63, "Wi-Fi passwords are at most 63 characters."),
    security: z.enum(["WPA", "WEP", "nopass"]),
    isVisible: z.boolean(),
  })
  .refine((v) => v.security === "nopass" || v.password.length === 0 || v.password.length >= 8 || v.security === "WEP", {
    path: ["password"],
    message: "WPA passwords are at least 8 characters.",
  })
