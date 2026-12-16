# M8 — Table orders: plan (2026-12-17)

Spec: `docs/v2/SPEC.md` → Order engine. Flag: `V2_ORDERS` (needs `V2_EVENTS`, `V2_IDENTITY`,
`V2_CUSTOMERS`). Loyalty stamps need `V2_LOYALTY`; push needs `V2_NOTIFICATIONS`; order numbers in
Analytics need `V2_ANALYTICS`. With `V2_ORDERS` off: no routes, no nav item, no handlers.

## Owner answers (2026-12-17)

| Question | Answer |
|---|---|
| Must a guest have a Mooko profile to order? | **Placing an order creates a light profile** (the existing anonymous customer cookie), so every paid order can earn a stamp. Privacy page updated. |
| Table tags and plan limits | **Own `tables` limit**: Starter 15, Growth 50, Chain unlimited. Access points keep their limit. |
| Live view speed | **Within 5 seconds**: screens check every 5 s, sound on a new order. No SSE, no Realtime. |
| Where staff handle orders | **Counter + dashboard**: Orders tab on the PIN counter device; live Orders page for owners and managers, who alone can void a paid order. |

## Decisions (mine, inside the spec)

- **Tables.** New `order_tables (restaurant_id, branch_id, label, tag_code unique, active)`,
  owned by the Order engine. Tag code reuses the access-point alphabet (10 chars, ~49 bits).
  Tag URL `/o/<code>` (QR and NFC). "New tag" rotates the code if a sticker leaks. No delete
  once a table has orders; switch it off instead.
- **Orders.** `orders` (status new | preparing | served | paid | cancelled | voided,
  `ticket` = short number per branch and local day, total in minor units + currency,
  `client_key` unique), `order_items` (name, `variant_label`, unit price snapshot, qty, note),
  `order_status_history`. Prices and names are read from the menu at order time: visible,
  available items of this restaurant only; a variant must match one of the item's options.
  Max 20 lines, qty 1–20, note 140 chars.
- **Transitions** exactly as the spec table. Guests cancel only while `new`. Paid → voided by
  owner or manager with a reason.
- **Abuse.** Real tag needed; 3 open orders per table; 6 orders per guest per 10 minutes, and 30
  per network address per 10 minutes (higher, because a restaurant's guests share its Wi-Fi);
  double tap = one order (`client_key`). Staff must accept, so spam stays visible.
- **Guest flow.** `/o/<code>`: the menu with "Add" in the item sheet, a cart bar, place order
  (creates the profile cookie if missing). Then `/orders/<id>`: live status (5 s), cancel while
  new, notifications opt-in after the order. Only the order's own guest can open it.
- **Staff.** Counter: an Orders section at the top of `/staff` (built that way instead of a
  separate `/staff/orders` page, so staff keep one screen): the device's branch, columns New / Preparing / Served,
  sound on new, "late" after 2 minutes in New, buttons Accept, Served, Paid, Cancel. Dashboard
  `/dashboard/orders`: same board with a branch picker, plus Void on today's paid orders;
  `/dashboard/orders/tables`: add, rename, switch off, new tag, print tags (QR sheet).
- **Permissions** (`role_permissions`): `orders.handle` owner, manager, pin_staff;
  `orders.void` and `orders.tables` owner, manager. Staff actions re-check the live PIN session
  and device in the RPC (as loyalty does).
- **Events.** `order.placed`, `order.status_changed`, `order.paid`, `order.cancelled`,
  `order.voided`. Payloads: ids, status, totals, item ids and quantities. Never names or notes.
- **Loyalty.** `order.paid` → one stamp for the order's guest (card created if needed), same
  branch, cooldown and daily-cap checks as the counter; key `order:<id>`. `order.voided` → a new
  ledger kind `stamp_reversed` (−1, floored at 0); rewards already issued stay.
- **Notifications.** Rules (config rows): `order_placed` → push to the branch's registered
  devices that turned alerts on; `order_preparing`, `order_served`, `order_cancelled` → push to
  the guest. `push_subscriptions` gets a nullable `device_id` (exactly one of customer or
  device). Device list comes from Identity's read API.
- **Analytics.** `analytics_daily` gets `orders_placed`, `orders_paid`, `revenue_paid_minor`
  (bigint, voids subtracted on the void day); new `analytics_item_daily (restaurant, branch,
  day, menu_item_id, qty, orders)` from paid orders; dashboard adds orders, revenue and top 5
  items (names from the menu).
- **Service worker.** `/o` and `/orders` and `/staff` added to the never-cache list.
- **Customer merge.** Orders move to the surviving customer.

## Not in M8

Online payments, reservations, kitchen printers, per-item status, item options beyond the
existing size variants, editing an order after it is placed.
