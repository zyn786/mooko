import "server-only"
import { cacheLife, cacheTag } from "next/cache"
import { createPublicClient } from "@/lib/supabase/public"
import { brandFeatureSchema, brandLinkSchema, type BrandPage } from "./schemas"

export const BRAND_PAGE_TAG = "brand-page"

/** Used only if the row is missing (fresh database); the migration seeds the same content. */
const FALLBACK: BrandPage = {
  subtitle: "Restaurant software · Made in Pakistan",
  intro: "Your menu, Wi-Fi, hours and guest feedback behind one QR code or NFC tag.",
  ctaLabel: "Start your free trial",
  ctaNote: "30 days free · No card needed · Cancel anytime",
  showWhatsapp: true,
  showEmail: true,
  links: [],
  featuresTitle: "",
  features: [],
  founder: { name: "", role: "", bio: "", photoUrl: null, linkUrl: null },
}

/** Content for mooko.app/b/mooko (anon read). Expired immediately when the Super Admin saves. */
export async function getBrandPage(): Promise<BrandPage> {
  "use cache"
  cacheLife("hours")
  cacheTag(BRAND_PAGE_TAG)
  const { data, error } = await createPublicClient().from("brand_page").select("*").eq("id", true).maybeSingle()
  if (error) throw new Error(`Failed to load brand page: ${error.message}`)
  if (!data) return FALLBACK
  // Skip any malformed entry rather than breaking the page.
  const list = <T>(raw: unknown, schema: { safeParse: (v: unknown) => { success: boolean; data?: T } }) =>
    (Array.isArray(raw) ? raw : []).flatMap((item) => {
      const r = schema.safeParse(item)
      return r.success && r.data ? [r.data] : []
    })
  return {
    subtitle: data.subtitle,
    intro: data.intro,
    ctaLabel: data.cta_label,
    ctaNote: data.cta_note,
    showWhatsapp: data.show_whatsapp,
    showEmail: data.show_email,
    links: list(data.links, brandLinkSchema),
    featuresTitle: data.features_title,
    features: list(data.features, brandFeatureSchema),
    founder: {
      name: data.founder_name,
      role: data.founder_role,
      bio: data.founder_bio,
      photoUrl: data.founder_photo_url,
      linkUrl: data.founder_link_url,
    },
  }
}
