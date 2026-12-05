"use server"

import { refresh } from "next/cache"
import { requireUser } from "@/features/auth/session"
import { invalidatePublicRestaurant } from "@/features/public-page/invalidate"
import { getMyRestaurants } from "@/features/restaurants/queries"
import { type ActionResult, zodFieldErrors } from "@/lib/action-result"
import { isRestaurantImageUrl } from "@/lib/cloudinary"
import { friendlyDbError } from "@/lib/errors"
import { alreadyCreated, isRepeatInsert } from "@/lib/idempotency"
import { createClient } from "@/lib/supabase/server"
import {
  availabilitySchema,
  categorySchema,
  categoryVisibilitySchema,
  deleteSchema,
  itemFlagsSchema,
  itemSchema,
  moveToCategorySchema,
  reorderSchema,
  restoreItemSchema,
} from "./schemas"
import * as menu from "./service"

const DENIED: ActionResult<never> = { ok: false, error: "You don't have permission to edit this menu." }
const INVALID: ActionResult<never> = { ok: false, error: "Invalid request." }

async function requireRole(restaurantId: string, roles: string[] = ["owner", "manager"]) {
  const user = await requireUser()
  const membership = (await getMyRestaurants(user.id)).find((m) => m.restaurant.id === restaurantId)
  if (!membership || !roles.includes(membership.role)) return null
  return membership
}

/** After a write: expire the guest pages and re-render the dashboard. */
function done<T>(restaurantId: string, slug: string, message?: string, data?: T): ActionResult<T> {
  invalidatePublicRestaurant(restaurantId, [slug])
  refresh()
  return { ok: true, message, data }
}

function failed(error: unknown, where: string): ActionResult<never> {
  if (error instanceof menu.ServiceError) return { ok: false, error: friendlyDbError(error.db, error.where) }
  return { ok: false, error: friendlyDbError(error as { code?: string; message?: string }, where) }
}

// ---------- Categories ----------

export async function saveCategory(input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = categorySchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  }
  const { restaurantId, categoryId, requestId, name, description, isVisible } = parsed.data
  const membership = await requireRole(restaurantId)
  if (!membership) return DENIED
  const slug = membership.restaurant.slug
  const db = await createClient()
  try {
    if (categoryId) {
      const found = await menu.updateCategory(db, restaurantId, categoryId, { name, description, is_visible: isVisible })
      if (!found) return { ok: false, error: "Category not found." }
      return done(restaurantId, slug, "Category saved.", { id: categoryId })
    }
    const id = requestId ?? crypto.randomUUID()
    if (await alreadyCreated(db, "menu_categories", id)) return done(restaurantId, slug, "Category added.", { id })
    const menuId = await menu.ensureMenu(db, restaurantId)
    const count = await menu.countCategories(db, menuId)
    if (count >= menu.MAX_CATEGORIES) return { ok: false, error: `A menu can have up to ${menu.MAX_CATEGORIES} categories.` }
    const { error } = await menu.insertCategory(db, restaurantId, menuId, { id, name, description, isVisible }, count + 1)
    if (error && !isRepeatInsert(error, "menu_categories")) return failed(error, "menu.category.insert")
    return done(restaurantId, slug, "Category added.", { id })
  } catch (error) {
    return failed(error, "menu.category.save")
  }
}

export async function setCategoryVisibility(input: unknown): Promise<ActionResult> {
  const parsed = categoryVisibilitySchema.safeParse(input)
  if (!parsed.success) return INVALID
  const membership = await requireRole(parsed.data.restaurantId)
  if (!membership) return DENIED
  try {
    const db = await createClient()
    const found = await menu.updateCategory(db, parsed.data.restaurantId, parsed.data.categoryId, {
      is_visible: parsed.data.isVisible,
    })
    if (!found) return { ok: false, error: "Category not found." }
    return done(parsed.data.restaurantId, membership.restaurant.slug)
  } catch (error) {
    return failed(error, "menu.category.visibility")
  }
}

export async function deleteCategory(input: unknown): Promise<ActionResult> {
  const parsed = deleteSchema.safeParse(input)
  if (!parsed.success) return INVALID
  const membership = await requireRole(parsed.data.restaurantId)
  if (!membership) return DENIED
  try {
    const db = await createClient()
    const found = await menu.deleteCategory(db, parsed.data.restaurantId, parsed.data.id)
    if (!found) return { ok: false, error: "Category not found." }
    return done(parsed.data.restaurantId, membership.restaurant.slug, "Category deleted.")
  } catch (error) {
    return failed(error, "menu.category.delete")
  }
}

/** Saves a full new order: all categories (no categoryId) or all items of one category. */
export async function reorderMenu(input: unknown): Promise<ActionResult> {
  const parsed = reorderSchema.safeParse(input)
  if (!parsed.success) return INVALID
  const { restaurantId, categoryId, ids } = parsed.data
  const membership = await requireRole(restaurantId)
  if (!membership) return DENIED
  try {
    const db = await createClient()
    const ok = categoryId
      ? await menu.reorderItems(db, restaurantId, categoryId, ids)
      : await menu.reorderCategories(db, restaurantId, ids)
    if (!ok) return { ok: false, error: "The menu changed in another tab. Refresh and try again." }
    return done(restaurantId, membership.restaurant.slug)
  } catch (error) {
    return failed(error, "menu.reorder")
  }
}

// ---------- Items ----------

export async function saveItem(input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = itemSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: zodFieldErrors(parsed.error.issues) }
  }
  const d = parsed.data
  const membership = await requireRole(d.restaurantId)
  if (!membership) return DENIED
  if (d.imageUrl && !isRestaurantImageUrl(d.imageUrl, d.restaurantId)) {
    return { ok: false, error: "Upload images with the uploader.", fieldErrors: { imageUrl: "Invalid image." } }
  }
  const slug = membership.restaurant.slug
  const db = await createClient()
  try {
    const { data: restaurant } = await db.from("restaurants").select("currency").eq("id", d.restaurantId).single()
    const values: menu.ItemValues = {
      category_id: d.categoryId,
      name: d.name,
      description: d.description,
      image_url: d.imageUrl,
      price_minor: d.price,
      serving_size: d.servingSize,
      prep_minutes: d.prepMinutes,
      calories_kcal: d.calories,
      variants: d.variants,
      currency: restaurant?.currency ?? "PKR",
      is_available: d.isAvailable,
      is_visible: d.isVisible,
      is_featured: d.isFeatured,
    }

    if (d.itemId) {
      const current = await menu.readItem(db, d.restaurantId, d.itemId)
      if (!current) return { ok: false, error: "Item not found." }
      if (current.category_id !== d.categoryId) {
        // Changing category puts the item at the end of the new one.
        const moved = await menu.moveItemToCategory(db, d.restaurantId, d.itemId, d.categoryId)
        if (moved.error) return categoryError(moved.error, "menu.item.update")
      }
      // category_id was handled above (moving keeps the sort order valid).
      const rest: Partial<menu.ItemValues> = { ...values }
      delete rest.category_id
      await menu.updateItem(db, d.restaurantId, d.itemId, rest)
      return done(d.restaurantId, slug, "Item saved.", { id: d.itemId })
    }

    const id = d.requestId ?? crypto.randomUUID()
    if (await alreadyCreated(db, "menu_items", id)) return done(d.restaurantId, slug, "Item added.", { id })
    if ((await menu.countItems(db, d.restaurantId)) >= menu.MAX_ITEMS) {
      return { ok: false, error: `A menu can have up to ${menu.MAX_ITEMS} items.` }
    }
    const { error } = await menu.insertItem(db, d.restaurantId, id, values)
    if (error && !isRepeatInsert(error, "menu_items")) return categoryError(error, "menu.item.insert")
    return done(d.restaurantId, slug, "Item added.", { id })
  } catch (error) {
    return failed(error, "menu.item.save")
  }
}

/** 23503 = the category belongs to another restaurant or no longer exists (composite FK). */
function categoryError(error: { code?: string; message?: string }, where: string): ActionResult<never> {
  if (error.code === "23503") {
    return { ok: false, error: "Choose a valid category.", fieldErrors: { categoryId: "Invalid category." } }
  }
  return failed(error, where)
}

/** Copy an item into the same category, hidden from guests until edited. */
export async function duplicateItem(input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = deleteSchema.safeParse(input)
  if (!parsed.success) return INVALID
  const membership = await requireRole(parsed.data.restaurantId)
  if (!membership) return DENIED
  try {
    const db = await createClient()
    const source = await menu.readItem(db, parsed.data.restaurantId, parsed.data.id)
    if (!source) return { ok: false, error: "Item not found." }
    if ((await menu.countItems(db, parsed.data.restaurantId)) >= menu.MAX_ITEMS) {
      return { ok: false, error: `A menu can have up to ${menu.MAX_ITEMS} items.` }
    }
    const values: Partial<menu.ItemRow> = { ...source }
    delete values.id
    delete values.sort_order
    const suffix = " (copy)"
    const id = crypto.randomUUID()
    const { error } = await menu.insertItem(db, parsed.data.restaurantId, id, {
      ...(values as menu.ItemValues),
      name: `${source.name.slice(0, 80 - suffix.length)}${suffix}`,
      is_visible: false,
      is_featured: false,
    })
    if (error) return failed(error, "menu.item.duplicate")
    return done(parsed.data.restaurantId, membership.restaurant.slug, "Copy added — hidden from guests until you edit it.", {
      id,
    })
  } catch (error) {
    return failed(error, "menu.item.duplicate")
  }
}

/** Deletes an item and returns the row, so the dashboard can offer Undo. */
export async function deleteItem(input: unknown): Promise<ActionResult<{ row: menu.ItemRow }>> {
  const parsed = deleteSchema.safeParse(input)
  if (!parsed.success) return INVALID
  const membership = await requireRole(parsed.data.restaurantId)
  if (!membership) return DENIED
  try {
    const db = await createClient()
    const row = await menu.deleteItem(db, parsed.data.restaurantId, parsed.data.id)
    if (!row) return { ok: false, error: "Item not found." }
    return done(parsed.data.restaurantId, membership.restaurant.slug, "Item deleted.", { row })
  } catch (error) {
    return failed(error, "menu.item.delete")
  }
}

/** Undo a delete: puts the same row back (same id and position). */
export async function restoreItem(input: unknown): Promise<ActionResult> {
  const parsed = restoreItemSchema.safeParse(input)
  if (!parsed.success) return INVALID
  const { restaurantId, row } = parsed.data
  const membership = await requireRole(restaurantId)
  if (!membership) return DENIED
  if (row.image_url && !isRestaurantImageUrl(row.image_url, restaurantId)) return INVALID
  try {
    const db = await createClient()
    const { error } = await menu.restoreItem(db, restaurantId, row)
    if (error && !isRepeatInsert(error, "menu_items")) return categoryError(error, "menu.item.restore")
    return done(restaurantId, membership.restaurant.slug, "Item restored.")
  } catch (error) {
    return failed(error, "menu.item.restore")
  }
}

/** Owners, managers AND staff (D19). The RPC changes only `is_available` and audits it. */
export async function setItemAvailability(input: unknown): Promise<ActionResult> {
  const parsed = availabilitySchema.safeParse(input)
  if (!parsed.success) return INVALID
  const membership = await requireRole(parsed.data.restaurantId, ["owner", "manager", "staff"])
  if (!membership) return DENIED
  try {
    const db = await createClient()
    // The item must belong to this restaurant (the slug we invalidate depends on it).
    const { data: item, error: readError } = await db
      .from("menu_items")
      .select("id")
      .eq("id", parsed.data.itemId)
      .eq("restaurant_id", parsed.data.restaurantId)
      .maybeSingle()
    if (readError) return failed(readError, "menu.item.availability")
    if (!item) return { ok: false, error: "Item not found." }
    const { error } = await db.rpc("set_menu_item_availability", {
      p_item: parsed.data.itemId,
      p_available: parsed.data.isAvailable,
    })
    if (error) return failed(error, "menu.item.availability")
    return done(
      parsed.data.restaurantId,
      membership.restaurant.slug,
      parsed.data.isAvailable ? "Marked available." : "Marked unavailable.",
    )
  } catch (error) {
    return failed(error, "menu.item.availability")
  }
}

/** Show/hide on the public menu, feature/unfeature. */
export async function setItemFlags(input: unknown): Promise<ActionResult> {
  const parsed = itemFlagsSchema.safeParse(input)
  if (!parsed.success) return INVALID
  const { restaurantId, itemId, isVisible, isFeatured } = parsed.data
  const membership = await requireRole(restaurantId)
  if (!membership) return DENIED
  try {
    const db = await createClient()
    const found = await menu.updateItem(db, restaurantId, itemId, {
      ...(isVisible === undefined ? {} : { is_visible: isVisible }),
      ...(isFeatured === undefined ? {} : { is_featured: isFeatured }),
    })
    if (!found) return { ok: false, error: "Item not found." }
    return done(restaurantId, membership.restaurant.slug)
  } catch (error) {
    return failed(error, "menu.item.flags")
  }
}

export async function moveItemToCategory(input: unknown): Promise<ActionResult> {
  const parsed = moveToCategorySchema.safeParse(input)
  if (!parsed.success) return INVALID
  const { restaurantId, itemId, categoryId } = parsed.data
  const membership = await requireRole(restaurantId)
  if (!membership) return DENIED
  try {
    const db = await createClient()
    const { data, error } = await menu.moveItemToCategory(db, restaurantId, itemId, categoryId)
    if (error) return categoryError(error, "menu.item.move")
    if (!data) return { ok: false, error: "Item not found." }
    return done(restaurantId, membership.restaurant.slug, "Item moved.")
  } catch (error) {
    return failed(error, "menu.item.move")
  }
}
