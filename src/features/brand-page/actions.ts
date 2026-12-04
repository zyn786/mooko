"use server"

import { refresh, updateTag } from "next/cache"
import { requireAdminAal2 } from "@/features/super-admin/guard"
import { type ActionResult, zodFieldErrors } from "@/lib/action-result"
import { friendlyDbError } from "@/lib/errors"
import { isBrandImageUrl } from "@/lib/cloudinary"
import { createClient } from "@/lib/supabase/server"
import { BRAND_PAGE_TAG } from "./queries"
import { brandPageSchema } from "./schemas"

/** Super Admin: save mooko.app/b/mooko. RLS re-checks super admin + MFA; the change is audited by trigger. */
export async function saveBrandPage(input: unknown): Promise<ActionResult> {
  const parsed = brandPageSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  }
  if (!(await requireAdminAal2())) return { ok: false, error: "Admin verification required." }
  const d = parsed.data
  // Photos must come from our own uploader (brand folder), never an arbitrary URL.
  if (d.founder.photoUrl && !isBrandImageUrl(d.founder.photoUrl)) {
    return { ok: false, error: "Upload the photo with the uploader.", fieldErrors: { "founder.photoUrl": "Invalid image." } }
  }
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("brand_page")
    .update({
      subtitle: d.subtitle,
      intro: d.intro,
      cta_label: d.ctaLabel,
      cta_note: d.ctaNote,
      show_whatsapp: d.showWhatsapp,
      show_email: d.showEmail,
      links: d.links,
      features_title: d.featuresTitle,
      features: d.features,
      founder_name: d.founder.name,
      founder_role: d.founder.role,
      founder_bio: d.founder.bio,
      founder_photo_url: d.founder.photoUrl,
      founder_link_url: d.founder.linkUrl,
    })
    .eq("id", true)
    .select("id")
    .maybeSingle()
  if (error) return { ok: false, error: friendlyDbError(error, "admin.brand_page") }
  if (!data) return { ok: false, error: "The page couldn't be saved. Refresh and try again." }
  updateTag(BRAND_PAGE_TAG)
  refresh()
  return { ok: true, message: "Page saved. It's live now." }
}
