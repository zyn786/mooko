import "server-only"
import { cacheLife, cacheTag } from "next/cache"
import { restaurantTag } from "@/features/public-page/tags"
import { createPublicClient } from "@/lib/supabase/public"
import { createClient } from "@/lib/supabase/server"
import { parseFeaturedBadge, type FeaturedBadge } from "./featured"
import { parseTags, type MenuTag } from "./tags"

export type MenuItem = {
  id: string
  categoryId: string
  name: string
  description: string | null
  imageUrl: string | null
  priceMinor: number
  /** Regular price before a discount (shown struck through); null = no discount. */
  regularPriceMinor: number | null
  currency: string
  isAvailable: boolean
  isVisible: boolean
  isFeatured: boolean
  /** Label on the guest Featured card; null = none. */
  featuredBadge: FeaturedBadge | null
  /** e.g. "Serves 2", "250 ml". */
  servingSize: string | null
  prepMinutes: number | null
  caloriesKcal: number | null
  /** Size/price options; when present, priceMinor is the cheapest. */
  variants: MenuVariant[]
  /** Guest-facing labels (veg, spicy, new). */
  tags: MenuTag[]
}

export type MenuVariant = { label: string; priceMinor: number }

export type MenuCategory = {
  id: string
  name: string
  description: string | null
  isVisible: boolean
  items: MenuItem[]
}

export type Menu = { id: string | null; categories: MenuCategory[] }

type CategoryRow = {
  id: string
  name: string
  description: string | null
  is_visible: boolean
  sort_order: number
  items: {
    id: string
    category_id: string
    name: string
    description: string | null
    image_url: string | null
    price_minor: number
    compare_at_price_minor: number | null
    currency: string
    is_available: boolean
    is_visible: boolean
    is_featured: boolean
    featured_badge: string | null
    serving_size: string | null
    prep_minutes: number | null
    calories_kcal: number | null
    variants: unknown
    tags: string[]
    sort_order: number
  }[]
}

const SELECT =
  "id, name, description, is_visible, sort_order, items:menu_items(id, category_id, name, description, image_url, price_minor, compare_at_price_minor, currency, is_available, is_visible, is_featured, featured_badge, serving_size, prep_minutes, calories_kcal, variants, tags, sort_order)"

/** The DB checks the shape; this just narrows the JSON type and drops anything unexpected. */
function parseVariants(value: unknown): MenuVariant[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((v) =>
    v && typeof v === "object" && typeof v.label === "string" && typeof v.price_minor === "number"
      ? [{ label: v.label as string, priceMinor: v.price_minor as number }]
      : [],
  )
}

function shape(menuId: string | null, rows: CategoryRow[]): Menu {
  return {
    id: menuId,
    categories: [...rows]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description,
        isVisible: c.is_visible,
        items: [...(c.items ?? [])]
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((i) => ({
            id: i.id,
            categoryId: i.category_id,
            name: i.name,
            description: i.description,
            imageUrl: i.image_url,
            priceMinor: i.price_minor,
            regularPriceMinor: i.compare_at_price_minor,
            currency: i.currency,
            isAvailable: i.is_available,
            isVisible: i.is_visible,
            isFeatured: i.is_featured,
            featuredBadge: parseFeaturedBadge(i.featured_badge),
            servingSize: i.serving_size,
            prepMinutes: i.prep_minutes,
            caloriesKcal: i.calories_kcal,
            variants: parseVariants(i.variants),
            tags: parseTags(i.tags),
          })),
      })),
  }
}

/** Owner/manager view: everything, including hidden rows (RLS-scoped). */
export async function getMenuForDashboard(restaurantId: string): Promise<Menu> {
  const supabase = await createClient()
  const { data: menu, error } = await supabase
    .from("menus")
    .select("id")
    .eq("restaurant_id", restaurantId)
    .order("sort_order")
    .limit(1)
    .maybeSingle()
  if (error) throw new Error(`Failed to load menu: ${error.message}`)
  if (!menu) return { id: null, categories: [] }

  const { data, error: catError } = await supabase.from("menu_categories").select(SELECT).eq("menu_id", menu.id)
  if (catError) throw new Error(`Failed to load menu: ${catError.message}`)
  return shape(menu.id, (data ?? []) as CategoryRow[])
}

/**
 * Public menu as `anon` (RLS: visible rows of approved + published restaurants only).
 * Cached under the restaurant tag; menu edits expire it immediately.
 */
export async function getPublicMenu(restaurantId: string): Promise<Menu> {
  "use cache"
  cacheLife("hours")
  cacheTag(restaurantTag(restaurantId))

  const supabase = createPublicClient()
  const { data: menu, error } = await supabase
    .from("menus")
    .select("id")
    .eq("restaurant_id", restaurantId)
    .order("sort_order")
    .limit(1)
    .maybeSingle()
  if (error) throw new Error(`Failed to load menu: ${error.message}`)
  if (!menu) return { id: null, categories: [] }

  const { data, error: catError } = await supabase.from("menu_categories").select(SELECT).eq("menu_id", menu.id)
  if (catError) throw new Error(`Failed to load menu: ${catError.message}`)
  // Guests never see an empty category (RLS already dropped hidden items).
  const shaped = shape(menu.id, (data ?? []) as CategoryRow[])
  return { ...shaped, categories: shaped.categories.filter((c) => c.items.length > 0) }
}
