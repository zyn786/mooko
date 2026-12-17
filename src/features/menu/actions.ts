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
import { MAX_FEATURED } from "./featured"
import {
  availabilitySchema,
  categoryAvailabilitySchema,
  categoryBulkSchema,
  categorySchema,
  deleteSchema,
  itemSchema,
  moveSchema,
  reorderSchema,
} from "./schemas"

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
    regularPrice,
    servingSize,
    prepMinutes,
    calories,
    variants,
    imageUrl,
    isAvailable,
    isVisible,
    isFeatured,
    featuredBadge,
    tags,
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
    compare_at_price_minor: regularPrice,
    serving_size: servingSize,
    prep_minutes: prepMinutes,
    calories_kcal: calories,
    variants,
    currency: restaurant?.currency ?? "PKR",
    is_available: isAvailable,
    is_visible: isVisible,
    is_featured: isFeatured,
    featured_badge: isFeatured ? featuredBadge : null,
    tags,
  }

  // Featured cap (the DB trigger enforces it too; this gives the clearer message first).
  if (isFeatured) {
    let featuredQuery = supabase
      .from("menu_items")
      .select("id", { count: "exact", head: true })
      .eq("restaurant_id", restaurantId)
      .eq("is_featured", true)
    if (itemId) featuredQuery = featuredQuery.neq("id", itemId)
    const { count: featuredCount } = await featuredQuery
    if ((featuredCount ?? 0) >= MAX_FEATURED) {
      const { data: current } = itemId
        ? await supabase.from("menu_items").select("is_featured").eq("id", itemId).maybeSingle()
        : { data: null }
      // Already-featured items over an old cap can still be edited.
      if (!current?.is_featured) {
        return {
          ok: false,
          error: `You can feature up to ${MAX_FEATURED} items. Unfeature one first.`,
          fieldErrors: { isFeatured: `Up to ${MAX_FEATURED} featured items.` },
        }
      }
    }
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

/**
 * Copy an item right below the original, hidden from guests. Returns the copy's id so the editor
 * can open it straight away.
 */
export async function duplicateItem(input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = deleteSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  const membership = await requireManagerOf(parsed.data.restaurantId)
  if (!membership) return DENIED
  const supabase = await createClient()
  const { data: source, error: readError } = await supabase
    .from("menu_items")
    .select(
      "category_id, name, description, image_url, price_minor, compare_at_price_minor, currency, is_available, serving_size, prep_minutes, calories_kcal, variants, tags",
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
  const { data: siblings, error: siblingsError } = await supabase
    .from("menu_items")
    .select("id")
    .eq("category_id", source.category_id)
    .order("sort_order")
    .order("created_at")
  if (siblingsError) return { ok: false, error: friendlyDbError(siblingsError, "menu.item.duplicate") }

  const suffix = " (copy)"
  const { data: copy, error } = await supabase
    .from("menu_items")
    .insert({
      ...source,
      name: `${source.name.slice(0, 80 - suffix.length)}${suffix}`,
      restaurant_id: parsed.data.restaurantId,
      is_visible: false,
      is_featured: false,
      sort_order: (siblings?.length ?? 0) + 1,
    })
    .select("id")
    .single()
  if (error) return { ok: false, error: friendlyDbError(error, "menu.item.duplicate") }

  // Move the copy from the end of the category to just below the original. If this fails the
  // copy still exists (at the end), so report success either way.
  const order = (siblings ?? []).map((s) => s.id)
  order.splice(order.indexOf(parsed.data.id) + 1, 0, copy.id)
  const { data: updated, error: rpcError } = await supabase.rpc("reorder_menu_items", {
    p_category: source.category_id,
    p_ids: order,
  })
  if (rpcError || updated !== order.length) {
    console.error("menu.item.duplicate.reorder", rpcError?.message ?? "reorder_mismatch")
  }

  const { message } = done(
    parsed.data.restaurantId,
    membership.restaurant.slug,
    "Copy added below. It's hidden from guests until you turn on Show on menu.",
  ) as { message: string }
  return { ok: true, message, data: { id: copy.id } }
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

const STALE_ORDER: ActionResult = { ok: false, error: "The menu changed in the meantime. Try again." }
const sameSet = (a: string[], b: string[]) => a.length === b.length && new Set([...a, ...b]).size === a.length

/** Drag to reorder items inside one category: `ids` is the category's full new order. */
export async function reorderItems(input: unknown): Promise<ActionResult> {
  const parsed = reorderSchema.safeParse(input)
  if (!parsed.success || !parsed.data.parentId) return { ok: false, error: "Invalid request." }
  const { restaurantId, parentId: categoryId, ids } = parsed.data
  const membership = await requireManagerOf(restaurantId)
  if (!membership) return DENIED
  const supabase = await createClient()
  const { data: siblings, error } = await supabase
    .from("menu_items")
    .select("id")
    .eq("category_id", categoryId)
    .eq("restaurant_id", restaurantId)
  if (error) return { ok: false, error: friendlyDbError(error, "menu.item.reorder") }
  if (!sameSet((siblings ?? []).map((s) => s.id), ids)) return STALE_ORDER

  const { data: updated, error: rpcError } = await supabase.rpc("reorder_menu_items", { p_category: categoryId, p_ids: ids })
  if (rpcError || updated !== ids.length) {
    return { ok: false, error: friendlyDbError(rpcError ?? { message: "reorder_mismatch" }, "menu.item.reorder") }
  }
  return done(restaurantId, membership.restaurant.slug, "Order updated.")
}

/**
 * Select mode "Move to": move items to another category of the same restaurant, at its end (in
 * the order given). One update for all of them, so either every item moves or none does. Only the
 * category and position change (unlike saveItem, which rewrites and re-validates the whole item).
 */
export async function moveItemsToCategory(input: unknown): Promise<ActionResult> {
  const parsed = reorderSchema.safeParse(input)
  if (!parsed.success || !parsed.data.parentId || parsed.data.ids.length === 0) {
    return { ok: false, error: "Invalid request." }
  }
  const { restaurantId, parentId: categoryId, ids } = parsed.data
  const membership = await requireManagerOf(restaurantId)
  if (!membership) return DENIED
  const supabase = await createClient()

  const { data: target } = await supabase
    .from("menu_categories")
    .select("id")
    .eq("id", categoryId)
    .eq("restaurant_id", restaurantId)
    .maybeSingle()
  if (!target) return { ok: false, error: "Category not found." }

  const { data: moved, error } = await supabase
    .from("menu_items")
    .update({ category_id: categoryId })
    .in("id", ids)
    .eq("restaurant_id", restaurantId)
    .select("id")
  if (error) return { ok: false, error: friendlyDbError(error, "menu.item.move") }
  if ((moved ?? []).length !== ids.length) return STALE_ORDER

  // Moved items keep their old position numbers: put them after the category's own items.
  const movedSet = new Set(ids)
  const { data: siblings, error: listError } = await supabase
    .from("menu_items")
    .select("id")
    .eq("category_id", categoryId)
    .eq("restaurant_id", restaurantId)
    .order("sort_order")
  if (listError) return { ok: false, error: friendlyDbError(listError, "menu.item.move") }
  const order = [...(siblings ?? []).map((s) => s.id).filter((id) => !movedSet.has(id)), ...ids]
  const { data: updated, error: rpcError } = await supabase.rpc("reorder_menu_items", { p_category: categoryId, p_ids: order })
  if (rpcError || updated !== order.length) {
    return { ok: false, error: friendlyDbError(rpcError ?? { message: "reorder_mismatch" }, "menu.item.move") }
  }
  return done(restaurantId, membership.restaurant.slug, ids.length === 1 ? "Item moved." : "Items moved.")
}

/** Drag to reorder categories: `ids` is the menu's full new category order. */
export async function reorderCategories(input: unknown): Promise<ActionResult> {
  const parsed = reorderSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  const { restaurantId, ids } = parsed.data
  const membership = await requireManagerOf(restaurantId)
  if (!membership) return DENIED
  const supabase = await createClient()
  const { data: first } = await supabase
    .from("menu_categories")
    .select("menu_id")
    .eq("id", ids[0]!)
    .eq("restaurant_id", restaurantId)
    .maybeSingle()
  if (!first) return { ok: false, error: "Category not found." }
  const { data: siblings, error } = await supabase.from("menu_categories").select("id").eq("menu_id", first.menu_id)
  if (error) return { ok: false, error: friendlyDbError(error, "menu.category.reorder") }
  if (!sameSet((siblings ?? []).map((s) => s.id), ids)) return STALE_ORDER

  const { data: updated, error: rpcError } = await supabase.rpc("reorder_menu_categories", { p_menu: first.menu_id, p_ids: ids })
  if (rpcError || updated !== ids.length) {
    return { ok: false, error: friendlyDbError(rpcError ?? { message: "reorder_mismatch" }, "menu.category.reorder") }
  }
  return done(restaurantId, membership.restaurant.slug, "Order updated.")
}

/**
 * Mark every item of one category sold out (or available) in one transaction. Same roles as a
 * single item's switch (owner, manager, staff), re-checked here and inside the RPC, which only
 * touches that category of that restaurant. Returns the ids it changed; passing them back as
 * `itemIds` with the opposite value is the undo, so items that were already sold out stay so.
 */
export async function setCategoryAvailability(input: unknown): Promise<ActionResult<{ itemIds: string[] }>> {
  const parsed = categoryAvailabilitySchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  const { restaurantId, categoryId, value, itemIds } = parsed.data
  const user = await requireUser()
  const membership = (await getMyRestaurants(user.id)).find((m) => m.restaurant.id === restaurantId)
  if (!membership || !["owner", "manager", "staff"].includes(membership.role)) return DENIED
  const supabase = await createClient()
  const { data, error } = await supabase.rpc("set_menu_category_availability", {
    p_restaurant: restaurantId,
    p_category: categoryId,
    p_available: value,
    ...(itemIds ? { p_items: itemIds } : {}),
  })
  if (error) return { ok: false, error: friendlyDbError(error, "menu.category.availability") }
  const changed = data ?? []
  if (changed.length > 0) done(restaurantId, membership.restaurant.slug, "")
  const noun = changed.length === 1 ? "item" : "items"
  return {
    ok: true,
    data: { itemIds: changed },
    message: value ? `${changed.length} ${noun} back on the menu.` : `${changed.length} ${noun} marked sold out.`,
  }
}

/** Show or hide a whole category from guests (its items keep their own settings). */
export async function setCategoryVisibility(input: unknown): Promise<ActionResult> {
  const parsed = categoryBulkSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Invalid request." }
  const { restaurantId, categoryId, value } = parsed.data
  const membership = await requireManagerOf(restaurantId)
  if (!membership) return DENIED
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("menu_categories")
    .update({ is_visible: value })
    .eq("id", categoryId)
    .eq("restaurant_id", restaurantId)
    .select("id")
    .maybeSingle()
  if (error) return { ok: false, error: friendlyDbError(error, "menu.category.visibility") }
  if (!data) return { ok: false, error: "Category not found." }
  return done(restaurantId, membership.restaurant.slug, value ? "Category shown to guests." : "Category hidden from guests.")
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
