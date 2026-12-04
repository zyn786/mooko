import "server-only"
import { cacheLife, cacheTag } from "next/cache"
import { createPublicClient } from "@/lib/supabase/public"

export const PLANS_TAG = "public-plans"

export type PublicPlan = {
  id: string
  slug: string
  name: string
  description: string | null
  priceMinor: number
  billingPeriod: string
  /** Custom-priced (Chain): "Contact us", never purchasable in-app. */
  contactSales: boolean
  /** "Most popular". */
  isFeatured: boolean
  limits: { branches?: number; menu_items?: number; team_members?: number; access_points?: number }
}

/** Active plans for /pricing (anon RLS: is_active only). Expired by Super Admin plan edits. */
export async function getPublicPlans(): Promise<PublicPlan[]> {
  "use cache"
  cacheLife("hours")
  cacheTag(PLANS_TAG)
  const { data, error } = await createPublicClient()
    .from("plans")
    .select("id, slug, name, description, price_minor, billing_period, limits, contact_sales, is_featured")
    .eq("is_active", true)
    .order("sort_order")
  if (error) throw new Error(`Failed to load plans: ${error.message}`)
  return (data ?? []).map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    priceMinor: p.price_minor,
    billingPeriod: p.billing_period,
    contactSales: p.contact_sales,
    isFeatured: p.is_featured,
    limits: (p.limits ?? {}) as PublicPlan["limits"],
  }))
}
