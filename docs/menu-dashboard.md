# Menu dashboard (current)

The dashboard's **Digital menu** page (`/dashboard/menu`) as it is on the `production-readiness` branch
today (commit `9d8952f`).
The reverted redesign is described separately in `menu-builder-redesign.md`.

## Who sees what

| Role | `/dashboard/menu` shows |
| --- | --- |
| Owner, manager | **Digital menu** editor: categories, items, live preview |
| Staff | **Menu availability** board: mark items sold out / back on, nothing else |
| Guest | Not the dashboard: guests see changes on the public menu at `/b/<slug>/menu` |

## Owner / manager editor

Route: `src/app/dashboard/menu/page.tsx` → `MenuEditor` (`features/menu/components/menu-editor.tsx`).

### Page header

- Title "Digital menu" and subtitle.
- **Preview** (opens the guest menu in a new tab), shown only when the page is live and has categories.
- **Add category**, shown once at least one category exists.
- Plan-limit notice (`PlanLimitNotice`) at 80 % and 100 % of the plan's item limit.

### Summary and toolbar

- One line of counts: categories · items · sold out · hidden.
- Pinned toolbar: search box ("Search N items") and category jump chips (anchor links).
- Search matches item name and description, plus category name. While searching, Move up / down is hidden.

### Categories (one card each, stacked)

- Name, "Hidden" badge, item count, sold-out count, description (2 lines).
- **Edit** opens the category dialog.
- **⋯** menu: Move up, Move down, Delete category (browser confirm; deletes its items too).

### Items (rows inside each category card)

- Photo thumbnail (greyed when sold out), name, price, 1-line description.
- Badges: Featured, Sold out, Hidden, details line ("Serves 2 · 15 min · 450 kcal").
- **Available** switch (also works for staff).
- **Edit** opens the item dialog.
- **⋯** menu: Move up, Move down, Duplicate (copy is hidden and not featured until edited), Delete (browser confirm).
- Each card ends with **Add item** (or **Add first item** when the category is empty).
- Phones / tablets (< 1024 px): floating **Add item** button above the tab bar, defaults to the first category.

### Empty menu

"Start your menu" card with one **Add category** button.

### Live preview

`LivePreview` on the right from 1280 px. The guest menu in an iPhone-sized iframe
(view-only), reloads after every save, with QR code, Copy link and Open. If the menu section is
switched off, it shows the restaurant page instead. Shows "Your page isn't live yet" until approved and published.

## Forms (centred dialogs)

**Category** (`category-dialog.tsx`): Name (max 60), quick-pick chips (Starters, Mains, BBQ, Desserts,
Hot drinks, Cold drinks, Breakfast) when adding, Description (optional, max 300, help text "Shown under
the category name on your menu."), Show on menu. Fields stop at their limit; the character counter
appears only from 80 % of it.

**Item** (`item-dialog.tsx`), in this order:

1. Photo (optional; resized in the browser, uploaded to Cloudinary through a signed upload)
2. Name (max 80)
3. Category
4. Price (one price per item)
5. Description (optional, max 500)
6. More details (optional, folded behind "+ Serving size, prep time, calories"; opens by itself when one is
   set or has an error): Serving size (max 40), Prep time (1–240 min), Calories (0–10,000 kcal)
7. Switches: Available, Show on menu, Featured

Buttons: Cancel, **Add & add another** (adding only: saves, keeps the pop-up open with an empty form in the
same category, cursor in Name) and **Add item** / **Save item**. Enter in a field = Add item.

On phones (< 640 px) both forms are full-screen sheets with a 44 px close button; when adding an item,
Cancel is dropped (✕ closes) to make room for Add & add another. On tablet and desktop the cursor starts in
Name. After a failed save, focus moves to the first invalid field.

**Sizes are hidden in the UI for now.** The backend still supports them (`variants` column, Zod schema,
`saveItem`), but the form always saves one price (`variants: []`), the dashboard shows no "N sizes" badge, and
guests see no "from" price or "Sizes and prices" list. Editing an item that still has sizes in the database
replaces them with the single price shown in the form (the cheapest size).

The description has help text under it ("What's in it, how it's cooked, how spicy it is."); fields stop
at their limit and the character counter appears only from 80 % of it.

Prices are typed as "650" or "650.50" and stored as minor units. Field errors show inline.

## Staff availability board

`availability-board.tsx`: "Find an item" search, items grouped by category, one switch per item.
Uses `setItemAvailability` only.

## Server actions (`features/menu/actions.ts`)

Every action parses input with Zod, re-checks the user's role for that restaurant, writes through the
user's Supabase client (RLS applies), then expires the guest pages (`invalidatePublicRestaurant`) and refreshes the dashboard.

| Action | Who | Notes |
| --- | --- | --- |
| `saveCategory` | owner, manager | Create or edit. Creates the default menu on first use. Max 50 categories. Idempotent create (request id). |
| `deleteCategory` | owner, manager | Deletes its items too. |
| `saveItem` | owner, manager | Create or edit. Max 500 items (plan limit is lower, enforced by DB trigger). Image URL must belong to the restaurant. Idempotent create. |
| `duplicateItem` | owner, manager | Copy at end of the category, hidden, not featured. |
| `deleteItem` | owner, manager | |
| `setItemAvailability` | owner, manager, staff | Via `set_menu_item_availability` RPC (changes only `is_available`, audited). |
| `moveCategory` / `moveItem` | owner, manager | One step up/down; saves the full order with `reorder_menu_categories` / `reorder_menu_items`. |

Validation lives in `features/menu/schemas.ts`. Formatting helpers in `features/menu/format.ts`.

## Data

| Table | Key columns |
| --- | --- |
| `menus` | `restaurant_id`, `name`, `sort_order` (one default menu per restaurant) |
| `menu_categories` | `menu_id`, `restaurant_id`, `name`, `description`, `is_visible`, `sort_order` |
| `menu_items` | `category_id`, `restaurant_id`, `name`, `description`, `image_url`, `price_minor` (bigint) + `currency`, `is_available`, `is_visible`, `is_featured`, `serving_size`, `prep_minutes`, `calories_kcal`, `variants` (jsonb), `sort_order` |

- Money is minor units + currency, never floats.
- `variants` is checked by `app.menu_variants_ok`.
- Plan item limit: `app.enforce_plan_limit` BEFORE INSERT trigger on `menu_items` (Starter 50, Growth 150; admin-editable).
- RLS on all three tables; a composite foreign key stops an item pointing at another restaurant's category.

## Tests

- E2E: `tests/e2e/menu.spec.ts`, `dashboard-tools.spec.ts` (search, duplicate), `staff.spec.ts`, `plan-limits.spec.ts`, `journeys.spec.ts`, `responsive.spec.ts`.
