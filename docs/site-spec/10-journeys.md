# Journeys

End-to-end paths through Mooko, one per person and goal. Each step links to the page or handler spec
that holds its screenshots, copy, controls and checks; this file holds only what connects the steps:
the order, the server action or RPC, the event, the email or push, and where the path can break.
Branch `v2-milestones`, 2026-12-29.

**Evidence.** Every step was rendered or probed on its own in Steps 4-10 (local builds, local Supabase;
see each linked spec). The journeys were not re-run as one continuous session for this file. Links
that cross the event outbox (push, the welcome email, loyalty after a paid order) are from code: the
local database has no tick job, so deliveries stay `pending` (Step 7; `api/api-cron-tick.md`).

**Flag column.** V1 = works with every V2 flag off. V2 names the flags that must be on
(`08-feature-flags.md`; `ORDERS` also needs `EVENTS`, `IDENTITY` and `CUSTOMERS`).

| # | Journey | Person | Flags |
|---|---|---|---|
| J1 | Scan a code and read the menu | guest | V1 |
| J2 | Get the Wi-Fi password | guest | V1 |
| J3 | Leave private feedback, then a Google review | guest | V1 |
| J4 | Register a restaurant and go live | new owner | V1 (welcome email V2 `NOTIFICATIONS`) |
| J5 | Sign in and out | owner, manager, staff | V1 |
| J6 | Invite a team member | owner → invitee | V1 |
| J7 | Handle feedback | owner, manager | V1 |
| J8 | Build the menu, by hand or from a scan | owner, manager | V1 |
| J9 | Print and place QR codes and NFC tags | owner, manager | V1 |
| J10 | Trial, pay by hand, approval | owner → Super Admin | V1 |
| J11 | Plan lapses and comes back | owner, guest | V1 |
| J12 | Set up the counter: staff, PINs, device | owner → counter staff | V2 `IDENTITY` |
| J13 | Order at the table, pay at the counter | guest → counter staff | V2 `ORDERS` |
| J14 | Join a stamp card and earn a reward | guest → counter staff | V2 `LOYALTY` |
| J15 | Confirm a WhatsApp number | guest → Meta | V2 `CUSTOMERS` |
| J16 | Send an offer, and stop offers | owner → guest | V2 `BROADCASTS` |
| J17 | Create a restaurant for an owner | Super Admin → owner | V1 |
| J18 | Replay a failed delivery | Super Admin | V2 `EVENTS` |

---

## J1. Scan a code and read the menu (guest, V1)

| Step | Where | The person | The system |
|---|---|---|---|
| 1 | printed QR or NFC tag → [`/b/<slug>/<code>`](customer/b-slug-code.md) (older prints: [`/t/<code>`](customer/t-code.md)) | points the camera or taps | looks up the code; 302 to the café page or its menu (the code's destination); counts the scan after the redirect (`record_scan`) |
| 2 | [`/b/<slug>`](customer/b-slug.md) | sees the café: hours, Wi-Fi, directions, feedback, socials | beacon `profile_view` to [`/api/events`](api/api-events.md) |
| 3 | [`/b/<slug>/menu`](customer/b-slug-menu.md) | searches, opens an item | beacon `menu_view` |
| 4 | leaves by maps, phone, socials or Google review | — | beacons for each tap |

Breaks: unknown or switched-off code → [`/t-not-found`](public/t-not-found.md); café plan not active →
[`/unavailable`](public/unavailable.md) (J11); unpublished, suspended or archived café → the café 404
"This page isn't available"; offline → [`/offline`](public/offline.md). The scan limit (120 per minute per
IP) fails open.

## J2. Get the Wi-Fi password (guest, V1)

| Step | Where | The person | The system |
|---|---|---|---|
| 1 | [`/b/<slug>`](customer/b-slug.md) | taps Wi-Fi | POST [`/api/wifi`](api/api-wifi.md) |
| 2 | Wi-Fi sheet | copies the password or joins | decrypts the main location's password for this request only; records `wifi_reveal` |

Breaks: Wi-Fi section off, hidden, or plan not active → 404 and no password; 20 reveals per hour per
visitor per café → 429. Only the main location's Wi-Fi is served (`api/api-wifi.md`, Known issues).

## J3. Leave private feedback, then a Google review (guest, V1)

| Step | Where | The person | The system |
|---|---|---|---|
| 1 | [`/b/<slug>`](customer/b-slug.md) Feedback tile → sheet (or [`/feedback/<slug>`](customer/feedback-restaurantSlug.md) without JS) | rates overall, food, service, atmosphere; writes a note; adds name and phone | — |
| 2 | "Send feedback" | — | `submitFeedback` (guest action) stores the row; alert email "New <n>-star feedback for <restaurant>" to active owners and managers when the café's alert setting allows (all, or below 4 only); the alert never carries guest contact details |
| 3 | thank-you state | sees the Google review link (shown to every guest, no gating) | — |
| 4 | owner side | — | continues in J7 |

## J4. Register a restaurant and go live (new owner, V1)

| Step | Where | The person | The system |
|---|---|---|---|
| 1 | [`/`](public/home.md) or [`/pricing`](public/pricing.md) | "Start free trial" | → `/register` |
| 2 | [`/register`](public/register.md) | types an email | creates or reuses the account; sends the sign-in code email; cookie `mooko_pending_login` (10 min) with `next=/onboarding` |
| 3 | [`/auth/verify`](public/auth-verify.md) | enters the 6-digit code from "Your Mooko sign-in code" | session starts; → `/onboarding` (the link in the same email goes through [`/auth/callback`](public/auth-callback.md)) |
| 4 | [`/onboarding`](public/onboarding.md) | name, city, logo → menu → Wi-Fi and hours → test scan → table cards | `register_restaurant` after the name: restaurant `active` with a 30-day trial, main branch, owner membership; publishes `owner.signed_up` (welcome email with V2 notifications on). Later steps save to that café; the scan step notices a real scan |
| 5 | [`/dashboard`](owner/dashboard.md) | does what is left on the checklist | each item opens its step and returns |
| 6 | [`/dashboard/profile`](owner/dashboard-profile.md) | adds phone, address, cover photo | page is already live at `/b/<slug>` |
| 7 | J8 menu, J9 codes | — | — |

Breaks: 3 restaurants per account (`limit_reached`); 10 tries per hour. The "waiting for approval"
screens on Onboarding and Profile are dead paths: restaurants are created `active`
(`public/onboarding.md`, Known issues).

## J5. Sign in and out (owner, manager, staff by email; V1)

| Step | Where | The person | The system |
|---|---|---|---|
| 1 | [`/login`](public/login.md) (or a guard's redirect with `next`) | types the email | `requestLoginCode` → code email |
| 2 | [`/auth/verify`](public/auth-verify.md) | enters the code | `verifyLoginCode`; activates waiting invitations; → `next` or `/dashboard` |
| 3 | [`/dashboard`](owner/dashboard.md) | works | — |
| 4 | profile menu "Sign out", or [`/dashboard/settings/account`](owner/dashboard-settings-account.md) "Sign out of all devices" | — | `signOut` / `signOutEverywhere` → `/login` |

Super Admins add a second step: the authenticator screen at `/super-admin` (MFA gate,
`admin/super-admin.md`). Details of codes, cookies and lifetimes: `03-auth-and-roles.md`.

## J6. Invite a team member (owner → invitee, V1)

| Step | Where | The person | The system |
|---|---|---|---|
| 1 | [`/dashboard/staff`](owner/dashboard-staff.md) "Invite" | email, optional name, role (Manager, Staff, Owner), branches for staff | `inviteMember`: member row `invited`, expires in 14 days; email "You've been invited to <restaurant> on Mooko" |
| 2 | invitee's inbox → [`/login`](public/login.md) or the link | signs in with that email (J5) | invitation activated on sign-in |
| 3 | [`/dashboard`](owner/dashboard.md) | sees what the role allows | managers: profile, menu, day-to-day; staff: sold-out switches and feedback, no guest contacts |
| 4 | owner later | changes role, branches, or turns access off | `changeMemberRole`, `setMemberBranches`, `setMemberActive` |

## J7. Handle feedback (owner, manager; V1)

| Step | Where | The person | The system |
|---|---|---|---|
| 1 | alert email (J3) or [`/dashboard`](owner/dashboard.md) "Open inbox" | opens the inbox | — |
| 2 | [`/dashboard/feedback`](owner/dashboard-feedback.md) | reads; replies on WhatsApp, by phone or email (links leave Mooko) | — |
| 3 | "Mark reviewed" or archive; "Mark all reviewed" | — | `setFeedbackStatus`, `markAllFeedbackReviewed` |
| 4 | "Download CSV" | — | [`/api/feedback/export`](api/api-feedback-export.md): same filters, with guest contacts; 20 per hour |
| 5 | alert settings | all, below 4, or off | `saveFeedbackAlerts` |

Super Admins see feedback numbers only, never messages or contacts.

## J8. Build the menu, by hand or from a scan (owner, manager; V1)

| Step | Where | The person | The system |
|---|---|---|---|
| 1 | [`/dashboard/menu`](owner/dashboard-menu.md) | "Add category", "Add item" (photo, price, discount, tags) | `saveCategory`, `saveItem`; photos signed by [`/api/uploads/sign`](api/api-uploads-sign.md) and uploaded straight to Cloudinary |
| 1b | same page, menu scan button | uploads up to 6 photos or a PDF | [`/api/menu-import`](api/api-menu-import.md) returns a draft (nothing saved; 10 scans per café per day by default) |
| 2b | scan review | edits, unticks, "Add" | `applyMenuImportAction` adds only (never edits or deletes existing items) |
| 3 | reorder, bulk sold-out, move, delete | — | `reorderItems`, `moveItemsToCategory`, `setItemAvailability`, … |
| 4 | "View as guest" → [`/b/<slug>/menu`](customer/b-slug-menu.md) | checks the result | public cache refreshed by the actions |

Breaks: plan item limit → notice with "Upgrade plan" → J10.

## J9. Print and place QR codes and NFC tags (owner, manager; V1)

| Step | Where | The person | The system |
|---|---|---|---|
| 1 | [`/dashboard/qr`](owner/dashboard-qr.md) "New QR / NFC" | label, destination (page or menu) | `createAccessPoint`: 10-character code |
| 2 | "Print cards" → [`/dashboard/qr/print`](owner/dashboard-qr-print.md), or PNG/SVG from [`/api/qr/<id>`](api/api-qr-id.md) | prints, or writes the link to an NFC tag | — |
| 3 | guests scan (J1) | — | scan counts appear on the card |

With ordering on, the same page makes one ordering tag per table (J13).

## J10. Trial, pay by hand, approval (owner → Super Admin, V1)

| Step | Where | The person | The system |
|---|---|---|---|
| 1 | inbox | trial reminder emails at 10, 5 and 2 days; banners on Home and the top bar | [`/api/cron/subscriptions`](api/api-cron-subscriptions.md), hourly |
| 2 | [`/dashboard/settings/billing`](owner/dashboard-settings-billing.md) | picks a plan; pays by bank or wallet outside Mooko; enters the transaction ID; optional proof | proof to [`/api/payments/proof`](api/api-payments-proof.md) (private bucket); `submitPaymentAction`; emails "We received your payment details" (owner) and "Payment to verify: <restaurant>" (Super Admins) |
| 3 | [`/dashboard`](owner/dashboard.md) | sees "Your payment is being reviewed" | — |
| 4 | [`/super-admin/payments`](admin/super-admin-payments.md) → [`/super-admin/payments/<id>`](admin/super-admin-payments-id.md) | Super Admin checks the bank; opens the proof ([`/api/admin/payments/<id>/proof`](api/api-admin-payments-id-proof.md), 60 s link) | `startReviewAction`, notes |
| 5a | "Approve & activate" | — | `reviewPaymentAction` approve: subscription active or renewed; email "Your Mooko subscription is active 🎉" (or "…was renewed") |
| 5b | "Reject" with a reason | — | email "Update on your Mooko payment"; owner submits again (step 2) |
| 6 | later | renewal reminders at 7 and 3 days | same cron job |

Bank and wallet accounts shown in step 2 come from [`/super-admin/payment-settings`](admin/super-admin-payment-settings.md);
plans and prices from [`/super-admin/plans`](admin/super-admin-plans.md). Approve has no confirmation
step (`admin/super-admin-payments-id.md`).

## J11. Plan lapses and comes back (owner, guest; V1)

| Step | Where | The person | The system |
|---|---|---|---|
| 1 | — | trial or paid period ends (paid: after 7 days of grace) | `subscriptions_maintenance` sets `expired`; email "Your Mooko trial has ended" / "Your Mooko subscription has expired" (within 2 days of the end) |
| 2 | guest scans (J1) | — | 302 [`/unavailable`](public/unavailable.md): no café data shown; the café page and Wi-Fi refuse too |
| 3 | owner: [`/unavailable`](public/unavailable.md) "Sign in to bring it back" → `/login?next=/dashboard/settings/billing` | signs in, pays (J10) | — |
| 4 | after approval | — | codes and page work again with no reprint |

## J12. Set up the counter (owner → counter staff, V2 `IDENTITY`)

| Step | Where | The person | The system |
|---|---|---|---|
| 1 | [`/dashboard/staff`](owner/dashboard-staff.md) "Add counter staff" | name, 4-digit PIN | `addCounterStaffAction`, `setCounterPinAction` (needs a recent sign-in) |
| 2 | same page, on the counter tablet: register device | names the device | `registerDeviceAction`; "This device is registered as …" → `/staff` |
| 3 | [`/staff`](staff/staff.md) | taps their name tile, enters the PIN | `pinSignInAction`: staff session bound to that device; tabs Orders, Loyalty, Menu |
| 4 | Menu tab | marks dishes sold out | `setCounterAvailabilityAction`; guest menu shows "Sold out" |
| 5 | "End shift" | — | back to the name tiles |

Breaks: unregistered device → "Owner or manager sign-in" link; 5th wrong PIN locks the tile and emails
owners "<staff> is locked out at <restaurant>" (`staff.pin_locked`); owner unlocks in Team or revokes
the device.

## J13. Order at the table, pay at the counter (guest → counter staff, V2 `ORDERS`)

| Step | Where | The person | The system |
|---|---|---|---|
| 0 | [`/dashboard/qr`](owner/dashboard-qr.md) tables, print tags (J9) | owner | `createTableAction` |
| 1 | table tag → [`/o/<tag>`](customer/o-code.md) | builds a cart (kept in sessionStorage); "Place order" | `placeOrderAction`: makes a guest profile and cookie if none; `order_place` publishes `order.placed` → push "New order #<n> · <table>" to the branch's counter devices |
| 2 | [`/orders/<id>`](customer/orders-id.md) | watches the status; can cancel while New | `order_cancel_by_customer` → `order.cancelled` |
| 3 | [`/staff`](staff/staff.md) Orders (or [`/dashboard/orders`](owner/dashboard-orders.md)) | Accept → Served | `advanceOrderAction` → `order.status_changed`; guest page updates within 5 s; push "Your order #<n> is being prepared." / "…is on its way." |
| 4 | at the counter | guest pays cash or card outside Mooko; staff tap **Paid** | `order.paid`; guest page "Paid. Thank you!" |
| 5 | loyalty (when on) | — | `loyalty.onOrderPaid` → `loyalty_on_order_paid`: one stamp per paid order, never per item; continues in J14 |
| 6 | owner, same day | voids a paid order | `voidOrderAction` → `order.voided`; the stamp is taken back |

No online payment at any step. Breaks: sold-out item → "Sold out right now."; unknown or inactive table tag →
"This table tag isn't active" / "Please order at the counter or ask the staff."; staff Cancel → push "Your order #<n> was cancelled. Please ask the staff."

## J14. Join a stamp card and earn a reward (guest → counter staff, V2 `LOYALTY`)

| Step | Where | The person | The system |
|---|---|---|---|
| 0 | [`/dashboard/loyalty`](owner/dashboard-loyalty.md) | owner sets the card ("After 8 visits: Free cappuccino") and treats | `saveStampCardAction`, `savePerkAction` |
| 1 | [`/b/<slug>`](customer/b-slug.md) loyalty teaser → [`/me/card/<slug>`](member/me-card-slug.md) | "Get my card" | `joinLoyaltyAction` (`loyalty_join`); profile cookie made if none |
| 2 | at the counter | shows the rotating code (5-minute expiry) | `loyalty_issue_counter_code` |
| 3 | [`/staff`](staff/staff.md) Loyalty (or [`/dashboard/loyalty/scan`](owner/dashboard-loyalty-scan.md)) | staff scan or type the code; "Add stamp" under their PIN session | `counterStampAction` → ledger row in `loyalty_transactions`; `stamp.earned` → push "Stamp added: …" or "One more stamp and … is yours." |
| 4 | card full | — | `reward.issued` → push "Your reward is ready: …" |
| 5 | redeem at the counter | shows the code; staff "Redeem" | `counterRedeemAction` → `reward.redeemed` |
| 6 | [`/me`](member/me.md) | sees every café's card | — |

A visit alone never earns a stamp: only a paid order (J13) or a staff-confirmed walk-in (step 3).
Some rewards ask for a confirmed WhatsApp number first (J15).

## J15. Confirm a WhatsApp number (guest → Meta, V2 `CUSTOMERS`)

| Step | Where | The person | The system |
|---|---|---|---|
| 1 | [`/me`](member/me.md) (or the card's "confirm your WhatsApp number") | creates the profile; enters the number | `customer_start_verification` stores a code hash |
| 2 | "Open WhatsApp" | sends the prepared message to Mooko's number | — |
| 3 | Meta → [`/api/whatsapp/webhook`](api/api-whatsapp-webhook.md) | — | signature checked; confirmation completed; `customer.verified` (or `customer.merged` when the number already had a profile); no reply is sent |
| 4 | `/me` polling | sees "WhatsApp number verified." | loyalty receives the events right after the webhook |
| 5 | "Delete my profile" | confirms in the dialog | `customer_delete`: personal fields erased, consents revoked; cards and ledger stay on the emptied row |

## J16. Send an offer, and stop offers (owner → guest, V2 `BROADCASTS`)

| Step | Where | The person | The system |
|---|---|---|---|
| 0 | guest: [`/orders/<id>`](customer/orders-id.md), [`/me/card/<slug>`](member/me-card-slug.md) | turns on push and/or email offers for that café | consent rows |
| 1 | [`/dashboard/loyalty`](owner/dashboard-loyalty.md) Messages (old [`/dashboard/broadcasts`](owner/dashboard-broadcasts.md)) | title, message, guest group, channels, now or a time within 14 days | `createBroadcastAction` |
| 2 | — | — | [`/api/cron/tick`](api/api-cron-tick.md) starts it at the send time; email "<restaurant>: <title>" and/or push, only to guests who opted in |
| 3 | guest's email "Unsubscribe", mail app one-click, or push "Stop offers" | — | POST [`/api/unsubscribe/<token>`](api/api-unsubscribe-token.md) revokes that café and channel |
| 4 | a person opening the link | — | GET 303 → [`/u/<token>`](customer/u-token.md): one tap to confirm |

The production tick job is not switched on yet, so scheduled sends wait until it is.

## J17. Create a restaurant for an owner (Super Admin → owner, V1)

| Step | Where | The person | The system |
|---|---|---|---|
| 1 | sign in with the authenticator (J5) → [`/super-admin`](admin/super-admin.md) "New restaurant" | — | — |
| 2 | [`/super-admin/restaurants/create`](admin/super-admin-restaurants-create.md) | Restaurant name, Web address, Category, "Approve now" (off: starts pending), Owner email | `createRestaurant`: restaurant and main branch; owner invitation email |
| 3 | owner | signs in (J5) and continues from J4 step 5 | — |
| 4 | [`/super-admin/restaurants/<id>`](admin/super-admin-restaurants-id.md) | support later: status, plan, add an owner | `setRestaurantStatus`, `setSubscription`, `extendTrial`, `addOwner`; every change in [`/super-admin/audit-logs`](admin/super-admin-audit-logs.md) |

## J18. Replay a failed delivery (Super Admin, V2 `EVENTS`)

| Step | Where | The person | The system |
|---|---|---|---|
| 1 | — | a handler keeps failing (provider down) | retries after 1 min, 5 min, 30 min, 2 h, 12 h; then `dead` |
| 2 | [`/super-admin/events`](admin/super-admin-events.md) | fixes the cause, then "Replay" | `replayEventDelivery` queues it again (no confirmation) |
| 3 | next tick | — | delivered; handlers are idempotent on the event id |

---

## Gaps seen across journeys

From the linked specs, gathered here because they break a path rather than one page:

- **J4/J17, approval wording:** restaurants are created `active`, but Onboarding, Profile and the admin
  create page still describe a pending-approval step (`public/onboarding.md`, `owner/dashboard-profile.md`,
  `admin/super-admin-restaurants-create.md`).
- **J11, wrong reason on Home:** a café paused by its plan shows "…once Mooko approves your restaurant
  and you publish it." (`owner/dashboard.md`).
- **J10, plan limits:** the Plans page says limits are "not enforced yet", while owners are blocked at
  them (`admin/super-admin-plans.md`).
- **J13/J14/J16, outbox:** push alerts, the welcome email, stamps after a paid order and broadcasts all
  depend on the tick job, which is not on in production (`api/api-cron-tick.md`).
- **J7, J8, signed-out downloads:** the CSV exports and the menu scan answer a signed-out request with a
  redirect to sign-in rather than an error (`api/api-feedback-export.md`, `api/api-menu-import.md`).
- **J2, branch Wi-Fi:** Wi-Fi saved for a branch is never shown to guests (`api/api-wifi.md`).
