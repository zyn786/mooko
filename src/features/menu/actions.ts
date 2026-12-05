"use server"

import { refresh } from "next/cache"
import { requireUser } from "@/features/auth/session"
import { invalidatePublicRestaurant } from "@/features/public-page/invalidate"
import { getMyRestaurants } from "@/features/restaurants/queries"
import { type ActionResult, zodFieldErrors } from "@/lib/action-result"
import { isRestaurantImageUrl } from "@/lib/cloudinary"
import { friendlyDbError } from "@/lib/errors"
import { alreadyCreated, idFor, isRepeatInsert } from "@/lib/idempotency"
import { createClient } from "@/lib/supabase/server"
import { availabilitySchema, categorySchema, deleteSchema, itemSchema, moveSchema } from "./schemas"

const DENIED: ActionResult = { ok: false, error: "You don't have permission to edit this menu." }
const MAX_CATEGORIES = 50
const MAX_ITEMS = 500

async function requireManagerOf(restaurantId: string) {
  const user = await requireUser()
  const membership = (await getMyRestaurants(user.id)).find((m) => m.restaurant.id === restaurantId)
  if (!membership || !["owner", "manager"].includes(membership.role)) return null
  return membership
}

function done(restaurantId: string, slug: string, message: string): ActionResult {
  invalidatePublicRestaurant(restaurantId, [slug])
  refresh()
  return { ok: true, message }
}

/** Returns the restaurant's menu id, creating the default menu on first use. */
async function ensureMenu(supabase: Awaited<ReturnType<typeof createClient>>, restaurantId: string) {
  const { data: existing, error } = await supabase
    .from("menus")
    .select("id")
    .eq("restaurant_id", restaurantId)
    .order("sort_order")
    .limit(1)
    .maybeSingle()
  if (error) throw error
  if (existing) return existing.id
  const { data: created, error: insertError } = await supabase
    .from("menus")
    .insert({ restaurant_id: restaurantId, name: "Menu" })
    .select("id")
    .single()
  if (insertError) throw insertError
  return created.id
}

export async function saveCategory(input: unknown): Promise<ActionResult> {
  const parsed = categorySchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  }
  const { restaurantId, categoryId, requestId, name, description, isVisible } = parsed.data
  const membership = await requireManagerOf(restaurantId)
  if (!membership) return DENIED
  const supabase = await createClient()

  if (categoryId) {
    const { data, error } = await supabase
      .from("menu_categories")
      .update({ name, description, is_visible: isVisible })
      .eq("id", categoryId)
      .eq("restaurant_id", restaurantId)
      .select("id")
      .maybeSingle()
    if (error) return { ok: false, error: friendlyDbError(error, "menu.category.update") }
    if (!data) return { ok: false, error: "Category not found." }
    return done(restaurantId, membership.restaurant.slug, "Category saved.")
  }

  if (!categoryId && (await alreadyCreated(supabase, "menu_categories", requestId))) {
    return done(restaurantId, membership.restaurant.slug, "Category added.")
  }
  try {
    const menuId = await ensureMenu(supabase, restaurantId)
    const { count } = await supabase.from("menu_categories").select("id", { count: "exact", head: true }).eq("menu_id", menuId)
    if ((count ?? 0) >= MAX_CATEGORIES) return { ok: false, error: `A menu can have up to ${MAX_CATEGORIES} categories.` }
    const { error } = await supabase.from("menu_categories").insert({
      ...idFor(requestId),
      restaurant_id: restaurantId,
      menu_id: menuId,
      name,
      description,
      is_visible: isVisible,
      sort_order: (count ?? 0) + 1,
    })
    if (error && !isRepeatInsert(error, "menu_categories"))
      return { ok: false, error: friendlyDbError(error, "menu.category.insert") }
  } catch (error) {
    return { ok: false, error: friendlyDbError(error as { code?: string; message?: string }, "menu.ensure") }
  }
  return done(restaurantId, membership.restaurant.slug, "Category added.")
}

export async function deleteCategory(input: unknown): Promise<ActionResult> {
  const parsed = deleteSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  const membership = await requireManagerOf(parsed.data.restaurantId)
  if (!membership) return DENIED
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("menu_categories")
    .delete()
    .eq("id", parsed.data.id)
    .eq("restaurant_id", parsed.data.restaurantId)
    .select("id")
    .maybeSingle()
  if (error) return { ok: false, error: friendlyDbError(error, "menu.category.delete") }
  if (!data) return { ok: false, error: "Category not found." }
  return done(parsed.data.restaurantId, membership.restaurant.slug, "Category deleted.")
}

export async function saveItem(input: unknown): Promise<ActionResult> {
  const parsed = itemSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  }
  const {
    restaurantId,
    itemId,
    requestId,
    categoryId,
    name,
    description,
    price,
    servingSize,
    prepMinutes,
    calories,
    variants,
    imageUrl,
    isAvailable,
    isVisible,
    isFeatured,
  } = parsed.data
  const membership = await requireManagerOf(restaurantId)
  if (!membership) return DENIED
  if (imageUrl && !isRestaurantImageUrl(imageUrl, restaurantId)) {
    return { ok: false, error: "Upload images with the uploader.", fieldErrors: { imageUrl: "Invalid image." } }
  }

  const supabase = await createClient()
  const { data: restaurant } = await supabase.from("restaurants").select("currency").eq("id", restaurantId).single()
  const values = {
    category_id: categoryId,
    name,
    description,
    image_url: imageUrl,
    price_minor: price,
    serving_size: servingSize,
    prep_minutes: prepMinutes,
    calories_kcal: calories,
    variants,
    currency: restaurant?.currency ?? "PKR",
    is_available: isAvailable,
    is_visible: isVisible,
    is_featured: isFeatured,
  }

  if (itemId) {
    const { data, error } = await supabase
      .from("menu_items")
      .update(values)
      .eq("id", itemId)
      .eq("restaurant_id", restaurantId)
      .select("id")
      .maybeSingle()
    if (error) return { ok: false, error: friendlyDbError(error, "menu.item.update") }
    if (!data) return { ok: false, error: "Item not found." }
    return done(restaurantId, membership.restaurant.slug, "Item saved.")
  }

  if (await alreadyCreated(supabase, "menu_items", requestId))
    return done(restaurantId, membership.restaurant.slug, "Item added.")
  const { count } = await supabase
    .from("menu_items")
    .select("id", { count: "exact", head: true })
    .eq("restaurant_id", restaurantId)
  if ((count ?? 0) >= MAX_ITEMS) return { ok: false, error: `A menu can have up to ${MAX_ITEMS} items.` }
  const { count: inCategory } = await supabase
    .from("menu_items")
    .select("id", { count: "exact", head: true })
    .eq("category_id", categoryId)
  const { error } = await supabase
    .from("menu_items")
    .insert({ ...values, ...idFor(requestId), restaurant_id: restaurantId, sort_order: (inCategory ?? 0) + 1 })
  if (error && !isRepeatInsert(error, "menu_items")) {
    // 23503 = category belongs to another restaurant / doesn't exist (composite FK).
    if (error.code === "23503")
      return { ok: false, error: "Choose a valid category.", fieldErrors: { categoryId: "Invalid category." } }
    return { ok: false, error: friendlyDbError(error, "menu.item.insert") }
  }
  return done(restaurantId, membership.restaurant.slug, "Item added.")
}

/** Copy an item into the same category, hidden from guests until edited. */
export async function duplicateItem(input: unknown): Promise<ActionResult> {
  const parsed = deleteSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  const membership = await requireManagerOf(parsed.data.restaurantId)
  if (!membership) return DENIED
  const supabase = await createClient()
  const { data: source, error: readError } = await supabase
    .from("menu_items")
    .select(
      "category_id, name, description, image_url, price_minor, currency, is_available, serving_size, prep_minutes, calories_kcal, variants",
    )
    .eq("id", parsed.data.id)
    .eq("restaurant_id", parsed.data.restaurantId)
    .maybeSingle()
  if (readError) return { ok: false, error: friendlyDbError(readError, "menu.item.duplicate") }
  if (!source) return { ok: false, error: "Item not found." }

  const { count } = await supabase
    .from("menu_items")
    .select("id", { count: "exact", head: true })
    .eq("restaurant_id", parsed.data.restaurantId)
  if ((count ?? 0) >= MAX_ITEMS) return { ok: false, error: `A menu can have up to ${MAX_ITEMS} items.` }
  const { count: inCategory } = await supabase
    .from("menu_items")
    .select("id", { count: "exact", head: true })
    .eq("category_id", source.category_id)

  const suffix = " (copy)"
  const { error } = await supabase.from("menu_items").insert({
    ...source,
    name: `${source.name.slice(0, 80 - suffix.length)}${suffix}`,
    restaurant_id: parsed.data.restaurantId,
    is_visible: false,
    is_featured: false,
    sort_order: (inCategory ?? 0) + 1,
  })
  if (error) return { ok: false, error: friendlyDbError(error, "menu.item.duplicate") }
  return done(parsed.data.restaurantId, membership.restaurant.slug, "Copy added — hidden from guests until you edit it.")
}

export async function deleteItem(input: unknown): Promise<ActionResult> {
  const parsed = deleteSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  const membership = await requireManagerOf(parsed.data.restaurantId)
  if (!membership) return DENIED
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("menu_items")
    .delete()
    .eq("id", parsed.data.id)
    .eq("restaurant_id", parsed.data.restaurantId)
    .select("id")
    .maybeSingle()
  if (error) return { ok: false, error: friendlyDbError(error, "menu.item.delete") }
  if (!data) return { ok: false, error: "Item not found." }
  return done(parsed.data.restaurantId, membership.restaurant.slug, "Item deleted.")
}

/** Owners, managers AND staff (D19). The RPC changes only `is_available` and audits it. */
export async function setItemAvailability(input: unknown): Promise<ActionResult> {
  const parsed = availabilitySchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  const user = await requireUser()
  const membership = (await getMyRestaurants(user.id)).find((m) => m.restaurant.id === parsed.data.restaurantId)
  if (!membership || !["owner", "manager", "staff"].includes(membership.role)) return DENIED
  const supabase = await createClient()
  // The item must belong to this restaurant (the slug we invalidate depends on it).
  const { data: item, error: readError } = await supabase
    .from("menu_items")
    .select("id")
    .eq("id", parsed.data.itemId)
    .eq("restaurant_id", parsed.data.restaurantId)
    .maybeSingle()
  if (readError) return { ok: false, error: friendlyDbError(readError, "menu.item.availability") }
  if (!item) return { ok: false, error: "Item not found." }
  const { error } = await supabase.rpc("set_menu_item_availability", {
    p_item: parsed.data.itemId,
    p_available: parsed.data.isAvailable,
  })
  if (error) return { ok: false, error: friendlyDbError(error, "menu.item.availability") }
  return done(
    parsed.data.restaurantId,
    membership.restaurant.slug,
    parsed.data.isAvailable ? "Marked available." : "Marked unavailable.",
  )
}

function swap(ids: string[], id: string, direction: "up" | "down"): string[] | null {
  const index = ids.indexOf(id)
  const target = direction === "up" ? index - 1 : index + 1
  if (index === -1 || target < 0 || target >= ids.length) return null
  const next = [...ids]
  ;[next[index], next[target]] = [next[target]!, next[index]!]
  return next
}

export async function moveCategory(input: unknown): Promise<ActionResult> {
  const parsed = moveSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  const membership = await requireManagerOf(parsed.data.restaurantId)
  if (!membership) return DENIED
  const supabase = await createClient()

  const { data: category } = await supabase
    .from("menu_categories")
    .select("menu_id")
    .eq("id", parsed.data.id)
    .eq("restaurant_id", parsed.data.restaurantId)
    .maybeSingle()
  if (!category) return { ok: false, error: "Category not found." }
  const { data: siblings, error } = await supabase
    .from("menu_categories")
    .select("id")
    .eq("menu_id", category.menu_id)
    .order("sort_order")
    .order("created_at")
  if (error) return { ok: false, error: friendlyDbError(error, "menu.category.move") }

  const order = swap(
    (siblings ?? []).map((s) => s.id),
    parsed.data.id,
    parsed.data.direction,
  )
  if (!order) return { ok: true }
  const { data: updated, error: rpcError } = await supabase.rpc("reorder_menu_categories", {
    p_menu: category.menu_id,
    p_ids: order,
  })
  if (rpcError || updated !== order.length) {
    return { ok: false, error: friendlyDbError(rpcError ?? { message: "reorder_mismatch" }, "menu.category.reorder") }
  }
  return done(parsed.data.restaurantId, membership.restaurant.slug, "Order updated.")
}

export async function moveItem(input: unknown): Promise<ActionResult> {
  const parsed = moveSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  const membership = await requireManagerOf(parsed.data.restaurantId)
  if (!membership) return DENIED
  const supabase = await createClient()

  const { data: item } = await supabase
    .from("menu_items")
    .select("category_id")
    .eq("id", parsed.data.id)
    .eq("restaurant_id", parsed.data.restaurantId)
    .maybeSingle()
  if (!item) return { ok: false, error: "Item not found." }
  const { data: siblings, error } = await supabase
    .from("menu_items")
    .select("id")
    .eq("category_id", item.category_id)
    .order("sort_order")
    .order("created_at")
  if (error) return { ok: false, error: friendlyDbError(error, "menu.item.move") }

  const order = swap(
    (siblings ?? []).map((s) => s.id),
    parsed.data.id,
    parsed.data.direction,
  )
  if (!order) return { ok: true }
  const { data: updated, error: rpcError } = await supabase.rpc("reorder_menu_items", {
    p_category: item.category_id,
    p_ids: order,
  })
  if (rpcError || updated !== order.length) {
    return { ok: false, error: friendlyDbError(rpcError ?? { message: "reorder_mismatch" }, "menu.item.reorder") }
  }
  return done(parsed.data.restaurantId, membership.restaurant.slug, "Order updated.")
}
