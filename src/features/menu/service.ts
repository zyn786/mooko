import "server-only"
import { createClient } from "@/lib/supabase/server"
import type { Json } from "@/types/database"

/**
 * Menu data operations on the caller's Supabase client (RLS applies: owner/manager of the restaurant).
 * Server actions do auth, role and input checks first, then call these. Plan limits are enforced by
 * the BEFORE INSERT trigger on menu_items; reorders go through the reorder RPCs in one statement.
 */
export type Db = Awaited<ReturnType<typeof createClient>>
type DbError = { code?: string; message?: string }

export const MAX_CATEGORIES = 50
export const MAX_ITEMS = 500

/** Columns of a menu item row, as stored. Used for duplicate and undo-delete. */
export const ITEM_COLUMNS =
  "id, category_id, name, description, image_url, price_minor, currency, is_available, is_visible, is_featured, serving_size, prep_minutes, calories_kcal, variants, sort_order"

export type ItemRow = {
  id: string
  category_id: string
  name: string
  description: string | null
  image_url: string | null
  price_minor: number
  currency: string
  is_available: boolean
  is_visible: boolean
  is_featured: boolean
  serving_size: string | null
  prep_minutes: number | null
  calories_kcal: number | null
  variants: NonNullable<Json>
  sort_order: number
}

export type ItemValues = Omit<ItemRow, "id" | "sort_order">

export class ServiceError extends Error {
  constructor(
    readonly db: DbError,
    readonly where: string,
  ) {
    super(db.message ?? where)
  }
}

function check<T>(result: { data: T; error: DbError | null }, where: string): T {
  if (result.error) throw new ServiceError(result.error, where)
  return result.data
}

/** Like `check`, for queries that always return data on success (`.single()`, lists). */
function must<T>(result: { data: T; error: DbError | null }, where: string): NonNullable<T> {
  if (result.error || result.data === null || result.data === undefined) {
    throw new ServiceError(result.error ?? { message: "No data" }, where)
  }
  return result.data as NonNullable<T>
}

/** The restaurant's menu id, creating the default menu on first use. */
export async function ensureMenu(db: Db, restaurantId: string): Promise<string> {
  const existing = check(
    await db.from("menus").select("id").eq("restaurant_id", restaurantId).order("sort_order").limit(1).maybeSingle(),
    "menu.ensure",
  )
  if (existing) return existing.id
  const created = must(
    await db.from("menus").insert({ restaurant_id: restaurantId, name: "Menu" }).select("id").single(),
    "menu.ensure",
  )
  return created.id
}

export async function countCategories(db: Db, menuId: string) {
  const { count, error } = await db.from("menu_categories").select("id", { count: "exact", head: true }).eq("menu_id", menuId)
  if (error) throw new ServiceError(error, "menu.category.count")
  return count ?? 0
}

export async function countItems(db: Db, restaurantId: string) {
  const { count, error } = await db
    .from("menu_items")
    .select("id", { count: "exact", head: true })
    .eq("restaurant_id", restaurantId)
  if (error) throw new ServiceError(error, "menu.item.count")
  return count ?? 0
}

async function nextItemPosition(db: Db, categoryId: string) {
  const { data, error } = await db
    .from("menu_items")
    .select("sort_order")
    .eq("category_id", categoryId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw new ServiceError(error, "menu.item.position")
  return (data?.sort_order ?? 0) + 1
}

// ---------- Categories ----------

export async function insertCategory(
  db: Db,
  restaurantId: string,
  menuId: string,
  values: { id: string; name: string; description: string | null; isVisible: boolean },
  position: number,
) {
  return db.from("menu_categories").insert({
    id: values.id,
    restaurant_id: restaurantId,
    menu_id: menuId,
    name: values.name,
    description: values.description,
    is_visible: values.isVisible,
    sort_order: position,
  })
}

/** Returns false when the category isn't this restaurant's. */
export async function updateCategory(
  db: Db,
  restaurantId: string,
  categoryId: string,
  values: { name?: string; description?: string | null; is_visible?: boolean },
) {
  const row = check(
    await db
      .from("menu_categories")
      .update(values)
      .eq("id", categoryId)
      .eq("restaurant_id", restaurantId)
      .select("id")
      .maybeSingle(),
    "menu.category.update",
  )
  return row !== null
}

export async function deleteCategory(db: Db, restaurantId: string, categoryId: string) {
  const row = check(
    await db.from("menu_categories").delete().eq("id", categoryId).eq("restaurant_id", restaurantId).select("id").maybeSingle(),
    "menu.category.delete",
  )
  return row !== null
}

/** Saves a new category order. `ids` must be exactly the menu's categories. */
export async function reorderCategories(db: Db, restaurantId: string, ids: string[]) {
  const menuId = await ensureMenu(db, restaurantId)
  const siblings = must(await db.from("menu_categories").select("id").eq("menu_id", menuId), "menu.category.reorder")
  if (!sameSet(siblings.map((s) => s.id), ids)) return false
  const updated = check(await db.rpc("reorder_menu_categories", { p_menu: menuId, p_ids: ids }), "menu.category.reorder")
  return updated === ids.length
}

// ---------- Items ----------

export async function insertItem(db: Db, restaurantId: string, id: string, values: ItemValues) {
  const position = await nextItemPosition(db, values.category_id)
  return db.from("menu_items").insert({ ...values, id, restaurant_id: restaurantId, sort_order: position })
}

export async function updateItem(db: Db, restaurantId: string, itemId: string, values: Partial<ItemValues>) {
  const row = check(
    await db.from("menu_items").update(values).eq("id", itemId).eq("restaurant_id", restaurantId).select("id").maybeSingle(),
    "menu.item.update",
  )
  return row !== null
}

export async function readItem(db: Db, restaurantId: string, itemId: string): Promise<ItemRow | null> {
  return check(
    await db.from("menu_items").select(ITEM_COLUMNS).eq("id", itemId).eq("restaurant_id", restaurantId).maybeSingle(),
    "menu.item.read",
  ) as ItemRow | null
}

/** Deletes an item and returns the deleted row (for undo), or null if it wasn't found. */
export async function deleteItem(db: Db, restaurantId: string, itemId: string): Promise<ItemRow | null> {
  return check(
    await db.from("menu_items").delete().eq("id", itemId).eq("restaurant_id", restaurantId).select(ITEM_COLUMNS).maybeSingle(),
    "menu.item.delete",
  ) as ItemRow | null
}

/** Puts a deleted row back with its id and position (undo). */
export async function restoreItem(db: Db, restaurantId: string, row: ItemRow) {
  return db.from("menu_items").insert({ ...row, restaurant_id: restaurantId })
}

/** Moves an item to the end of another category. */
export async function moveItemToCategory(db: Db, restaurantId: string, itemId: string, categoryId: string) {
  const position = await nextItemPosition(db, categoryId)
  return db
    .from("menu_items")
    .update({ category_id: categoryId, sort_order: position })
    .eq("id", itemId)
    .eq("restaurant_id", restaurantId)
    .select("id")
    .maybeSingle()
}

/** Saves a new item order within a category. `ids` must be exactly that category's items. */
export async function reorderItems(db: Db, restaurantId: string, categoryId: string, ids: string[]) {
  const siblings = must(
    await db.from("menu_items").select("id").eq("category_id", categoryId).eq("restaurant_id", restaurantId),
    "menu.item.reorder",
  )
  if (!sameSet(siblings.map((s) => s.id), ids)) return false
  const updated = check(await db.rpc("reorder_menu_items", { p_category: categoryId, p_ids: ids }), "menu.item.reorder")
  return updated === ids.length
}

function sameSet(a: string[], b: string[]) {
  if (a.length !== b.length) return false
  const set = new Set(a)
  return b.every((id) => set.has(id)) && new Set(b).size === b.length
}
