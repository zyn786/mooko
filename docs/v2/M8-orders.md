# M8 — Table orders (built 2026-12-17)

Flag: `V2_ORDERS` (needs `V2_EVENTS`, `V2_IDENTITY`, `V2_CUSTOMERS`). Plan and owner answers:
`docs/v2/M8-orders-plan.md`. Migration: `supabase/migrations/20261217100000_v2_orders.sql`.
Engine: `src/lib/engines/order/` (`core.ts` holds the rules shared with the browser).

With the flag off nothing changes: `/o/…`, `/orders/…`, `/dashboard/orders` and its tables pages
return 404, the counter shows no Orders section, the nav has no Orders item, the Analytics page
has no order numbers, and every order handler is a no-op.

Loyalty stamps for paid orders also need `V2_LOYALTY`; order pushes need `V2_NOTIFICATIONS`
(and VAPID keys); order numbers on Analytics need `V2_ANALYTICS`.

## What it does

- **Tables.** Owners and managers add tables per branch (Orders → Tables): name, on/off, new tag
  (the old QR code stops working), delete (only a table that never had an order), print a QR
  sheet per branch. Each table has a 10-character tag; its link is `/o/<tag>` (QR or NFC).
  Plan limit `tables`: Starter 15, Growth 50, Chain unlimited; switched-off tables don't count.
- **Guest ordering** (`/o/<tag>`). The restaurant's menu with a + on every dish (adds the cheapest
  option, whose price is on the card), a dish sheet (option, item note, quantity), a bottom button
  and an order sheet (edit, quantities, note for staff), "Send order". The bag stays in this browser
  for three hours, per table (`mooko:bag:<tag>`), and is never queued offline. While an order is open
  the bottom button shows its status. "Order again" lists dishes of the guest's paid orders. Placing the first order
  quietly creates the guest's Mooko profile cookie (owner answer), so the paid order can earn a
  stamp. Names and prices are copied from the menu when the order is placed; sold-out or hidden
  items, unknown options, more than 20 lines or a quantity over 20 are refused.
- **Order status** (`/orders/<id>`). Only the browser that placed it can open it. Progress (sent,
  preparing, served, paid) refreshes every 5 seconds; the guest can cancel while it is still
  new, and put a cancelled order back in the bag ("Change my order", same tab only); the notifications opt-in appears after ordering.
- **Counter** (`/staff`, PIN session). Orders section first: New / Preparing / Served columns for
  the device's branch, refreshed every 5 seconds, a chime for new orders (after one tap, browser
  rule), new orders waiting over 2 minutes highlighted, buttons Accept, Served, Paid, Cancel
  (optional reason), orders left open for over 12 hours apart from the live ones, today's closed orders, and "New order alerts" (web push to this device).
- **Dashboard** (`/dashboard/orders`, owners and managers). The same board with a branch picker;
  owners and managers can void today's paid orders with a reason (audited).
- **Analytics.** "Table orders" on the Analytics page: paid revenue, paid orders, orders placed
  (with change vs the previous period), paid orders per day, top 5 items. Same range and branch
  choice as the guest numbers; limited managers see their branches only. Revenue is paid orders
  minus voided ones.

## Rules

| From | To | Who |
|---|---|---|
| new | preparing, cancelled | staff (PIN), manager, owner; the guest may cancel while new |
| preparing | served, cancelled | staff, manager, owner |
| served | paid | staff, manager, owner |
| paid | voided | manager, owner (reason 3–140 characters) |

Repeating the same move is a no-op (double tap). Limits: 3 open orders per table; 6 orders per
guest per 10 minutes; 30 per network address per 10 minutes; one order per client key.
Permissions (`role_permissions`): `orders.handle` owner, manager, pin_staff; `orders.void` and
`orders.tables` owner, manager. A PIN session is bound to its device's branch inside every RPC.

## Events

| Event | Payload | Key |
|---|---|---|
| `order.placed` | `order_id`, `customer_id`, `table_id`, `ticket`, `total_minor`, `currency`, `item_count` | `order.placed:<order>` |
| `order.status_changed` (to preparing or served) | `order_id`, `customer_id`, `table_id`, `ticket`, `from`, `to` | per order and target |
| `order.paid` | `order_id`, `customer_id`, `ticket`, `total_minor`, `currency`, `items[{menu_item_id, qty}]` | per order |
| `order.cancelled` | `order_id`, `customer_id`, `ticket`, `from`, `by` staff\|user\|customer | per order |
| `order.voided` | as paid | per order |

Actor: `customer` for placing and a guest's cancel, `staff` (PIN member) or `user` (owner or
manager) for moves.

Handlers: `loyalty.onOrderPaid` (one stamp, key `order:<id>`, same cooldown and daily-cap checks
as the counter, card created if needed), `loyalty.onOrderVoided` (ledger kind `stamp_reversed`,
−1 floored at 0; rewards already issued stay); `notification.onOrderPlaced` (push to the branch's
devices with alerts on, rule `order_placed`), `onOrderStatusChanged` (`order_preparing`,
`order_served`), `onOrderCancelled` (`order_cancelled`, only when staff cancel);
`analytics.onOrderPlaced`, `onOrderPaid`, `onOrderVoided`; `order.onCustomerMerged` (orders move
to the surviving guest). All idempotent on the event id. Payloads never carry names or notes.

## Not in M8

Online payments, reservations, kitchen printers, per-item status, more item options than the
existing size variants, editing an order after it is placed.

## Checks

- SQL: `supabase/tests/orders_smoke.sql` (tables and plan limit, placing with snapshots and
  options, client key, 3-open cap, sold-out items, guest read and cancel, PIN session bound to
  its device, staff without the permission refused, void by manager only, events, stamp and
  reversal idempotent, device push targets, analytics order columns and top items, merge, no
  direct table reads, audit rows); tenant matrix covers the new tables; identity smoke updated
  for the new `orders.handle` permission.
- Unit: `orders` (cart rules, moves, placing creates the profile, rate limit, action validation,
  staff and table permissions, counter alerts, merge handler), loyalty and analytics handler
  names and RPC arguments, `getOrderNumbers`, notification `notifyDevices`.
- Browser (local production build): owner adds a table at 320 px (duplicate name refused),
  prints the tag sheet, registers the counter and staff; guest orders at 320 px (option, note,
  quantity; profile cookie only after ordering); the counter board shows it within a poll;
  Accept → Served → Paid moves the guest's page; one stamp; owner voids from the dashboard and the
  stamp is taken back (audited); Analytics shows paid revenue without the void and the top item;
  guest cancels a new order; another browser can't open the order; service worker keeps `/o/`
  and `/orders/` private; no horizontal overflow; no browser errors.
