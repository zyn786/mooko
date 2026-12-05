# Menu builder redesign (2026-12-05)

> **Status: reverted, not live.** The production-readiness branch still uses the original editor
> described in section 1. The unfinished implementation is on branch `backup/menu-builder-redesign`
> (commit `134ca9a`). Still open there: on desktop a newly added item didn't show in the list, and on
> phones and tablets Esc didn't return focus to the button that opened the editor.

Rebuild of the owner's **Digital menu** builder (`/dashboard/menu`). Every capability is kept; the UI structure is
replaced. Staff keep their separate availability board (`availability-board.tsx`), which is unchanged.

## 1. Audit: what existed before

| Part | Where | Notes |
| --- | --- | --- |
| Route | `src/app/dashboard/menu/page.tsx` | Server component. Loads menu, restaurant and plan usage, renders `PageHeader` + `PlanLimitNotice` + `MenuEditor` + `LivePreview` (desktop ≥1280 only). Staff get `AvailabilityBoard`. |
| Editor | `features/menu/components/menu-editor.tsx` | Stacked category cards. Item rows with switch / Edit / ⋯. Search box and category jump chips. |
| Item form | `item-dialog.tsx` | Centred blocking `Dialog`. Photo, name, category, price / sizes, description, details, 3 switches. |
| Category form | `category-dialog.tsx` | Centred blocking `Dialog`. |
| Actions | `features/menu/actions.ts` | `saveCategory`, `deleteCategory`, `saveItem`, `duplicateItem`, `deleteItem`, `setItemAvailability`, `moveCategory`, `moveItem`. All Zod-parsed, owner/manager re-checked (availability also staff), idempotent creates via client request id, `invalidatePublicRestaurant` + `refresh()` after writes. |
| Validation | `features/menu/schemas.ts` | Category: name ≤ 60, description ≤ 300. Item: name ≤ 80, description ≤ 500, price as text to minor units, sizes 2–6 with unique names (cheapest becomes `price_minor`), serving ≤ 40, prep 1–240, kcal 0–10000. |
| Data | `menus`, `menu_categories`, `menu_items` | Money is `bigint` minor units + currency. `variants jsonb` validated by `app.menu_variants_ok`. Reorder RPCs `reorder_menu_categories(p_menu, p_ids)` and `reorder_menu_items(p_category, p_ids)` take the full ordered id list. |
| Plan limits | `app.enforce_plan_limit` BEFORE INSERT trigger on `menu_items` | Starter 50, Growth 150 (admin-editable). The UI reads `plan_usage` via `getPlanUsage`. |
| Image upload | `components/image-upload.tsx` (`useImageUpload`) + `lib/image-prep.ts` | Client-side resize/compress, signed Cloudinary upload (`/api/uploads/sign`), the server checks the URL belongs to the restaurant. |
| Preview | `components/dashboard/live-preview.tsx` + `preview-frame.tsx` | Same-origin iframe of `/b/<slug>/menu` at iPhone 17 size, view-only. Reloads when the `version` key (a hash of the menu) changes. QR + copy/open card under it. Hidden below 1280 px. |
| Public renderer | `features/menu/components/public/*` | `menu-browser.tsx` (chips, search, rows), `item-sheet.tsx`, `featured-strip.tsx`. |

### What broke at 375 / 768 / 1280

- **All widths:** every edit opens a centred modal that dims the list and the preview. Adding 20 items means 20
  open/close cycles. Optional fields and three switches sit between the required fields.
- **375:** the modal fills the screen but isn't a sheet (no thumb-reach Save until scrolled). There is no preview
  at all on phones.
- **768:** same as phone. The preview is hidden below 1280 px, and there's no button to open it.
- **1280:** the preview takes ~320 px, so the header actions squeeze into the left column. Empty categories show a
  large dashed box plus a full-width black button: two competing primary actions.

### The "stray horizontal line"

Checked in Chromium at 1568 × 900 and 390 × 844 with the Add item dialog open, probing every pixel row of the
dialog with `elementsFromPoint`. Nothing paints over the dialog. **It doesn't reproduce in the browser.** It's a
capture artifact: full-page capture tools scroll and stitch the page, and repeat sticky elements. The previous
build's pinned toolbar had a full-width `border-b`, which shows up as a line across the stitched image.

The rebuild can't reproduce it in either form. There are no centred modals, and there are no full-width sticky
borders: sticky bars use a background, not a rule across the viewport.

## 2. Data model

**No schema change.** Everything needed exists already: `sort_order` on categories and items, `is_visible` /
`is_available` / `is_featured`, `variants`, and the reorder RPCs. Existing menus keep working untouched, so no
migration is required.

New server operations reuse the existing tables, grants and RLS:

| Operation | How |
| --- | --- |
| Reorder by drag | Existing RPCs with the full new order (one statement, checked count). |
| Move item to category | Update `category_id` + `sort_order` (column grants exist). The composite FK rejects another restaurant's category. |
| Hide / feature | Update `is_visible` / `is_featured`. |
| Delete + undo | Delete returns the deleted row. Undo re-inserts the same row (same id), within the plan-limit trigger. |
| Quick add | The existing item create, with defaults (available, visible). |

## 3. Layout

| Width | Layout |
| --- | --- |
| ≥ 1440 | Four panes, each scrolling on its own: **Categories** · **Items** · **Editor** (inline, opens on select) · **Phone preview + QR**. |
| 1024–1439 | **Categories** · **Items** · right pane with an **Edit / Preview** segmented control. It shows the editor when something is selected, otherwise the preview. |
| 768–1023 | Category tabs on top, item list below. The editor is a right slide-over; Preview is a button that opens a sheet. |
| < 768 | Sticky header (title, usage, Preview) and sticky category chips (⋯ = category actions, + = new). Item rows with an availability switch. FAB "+ Item" above the tab bar and safe area. Editors open as full-height bottom sheets (100dvh) with a sticky Cancel / Save bar; the preview opens as a full-screen sheet with the QR / link. |

The 1440 breakpoint is measured on the viewport. The dashboard sidebar (256 px) is part of it, so the four panes
share ~1100–1250 px. Pane widths: categories 13–15 rem, editor 24 rem, preview sized by the existing
`--preview-scale`.

## 4. Interaction decisions

- **One form component for create and edit** (`item-form.tsx`, `category-form.tsx`), rendered in an inline panel
  (desktop) or a sheet (tablet / phone). No centred blocking modals. The only modal left is the confirm before
  deleting a **category**: it deletes its items too, so it gets a real confirm instead of undo.
- **Item form order:** photo, name, price (One price / Sizes), category, description, "More details" (collapsed:
  serving size, prep time, calories), Visibility last (Available, Show on public menu, Featured as compact
  switches). Character counters on name and description. Field errors appear inline and focus moves to the first
  invalid field.
- **Unsaved-changes guard:** closing a dirty form, selecting another row or leaving the page asks first.
- **Quick-add row** (≥ 1024): name + price at the top of the list. Enter adds and keeps focus in Name for the next
  item.
- **Optimistic** availability, visibility, featured, reorder, move and delete. Each rolls back with a toast on
  failure. Forms save explicitly.
- **Drag reorder** with dnd-kit: handles only (touch scrolling still works), keyboard sensor with announcements, and
  "Move up / down" in the ⋯ menu as the non-drag alternative. Reordering is off while search or a filter is active.
- **Item ⋯ menu:** Edit, Duplicate, Move to category, Hide / Show, Feature / Unfeature, Delete (undo toast, 6 s).
- **Search and filter chips:** All / Sold out / Hidden / No photo. Search covers every category and labels each
  row with its category.
- **Preview:** reloads the iframe (not the page) after each save, then scrolls to the changed item (guest rows
  carry `id="item-<id>"`). Not done: reflecting unsaved form values live; see "Open".
- **Empty state:** one-tap starter chips (Breakfast, Coffee, Mains, Desserts, Drinks) plus one primary button.
  Empty categories show a one-line hint and the same Add button the list uses.
- **Plan limit:** usage meter "n / limit items" in the header. At the limit, Add / quick-add / duplicate are
  disabled and the existing upgrade prompt shows. The DB trigger stays the real guard.
- **Mobile:** 44 px targets, 16 px inputs, `inputMode` decimal / numeric, sheets use `100dvh` and the safe area,
  no hover-only controls.
- **Text:** names and descriptions use `dir="auto"` (Urdu). PKR is formatted with thousands separators
  (`formatMoney`).
- **Visuals:** existing tokens only: black / lime / white, Plus Jakarta Sans headings, Inter body, existing
  radii.

## 5. Code layout

- `features/menu/service.ts` (server-only): data operations on a Supabase client. Actions call these.
- `features/menu/actions.ts`: auth + role + Zod, then the service, then invalidation.
- `features/menu/components/builder/*`: the new builder.
- Removed once at parity: `menu-editor.tsx`, `item-dialog.tsx`, `category-dialog.tsx`.

## 6. Open

- Live preview of **unsaved** form values (stretch goal) isn't built. The preview updates on save.
