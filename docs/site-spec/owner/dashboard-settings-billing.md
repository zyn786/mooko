# Plan & billing (owner dashboard)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/dashboard/settings/billing` | owner | complete | 2026-12-29 | all V2 flags on (port 3100); no flag (V1); the flags-off build renders the same page (state flags-off) | local test owner and manager of Caffé Praha (Growth plan, grandfathered, active, 1 branch, 3 dashboard members, 4 counter tiles, 5 devices); local test owner of Bc Cafe (Starter trial, sparse profile, no Wi-Fi); local test owner of Spec Test Cafe (Starter trial, made in Step 8b); a local account with no restaurant |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/dashboard/settings/billing/page.tsx`; `BillingClient` and `TrialCard` in `src/features/subscriptions/components/billing-client.tsx`; action `submitPaymentAction` (`src/features/subscriptions/actions.ts`); data `getBillingData` (`queries.ts:57`); proof upload `POST /api/payments/proof` | code |
| Who can open it | owners (`getRestaurantAccess(["owner"])`); others see "Only the owner manages billing."; no restaurant: "No restaurant yet." | code, browser |
| Title | "Plan & billing · Mooko" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

Shows the subscription state and lets the owner pay by hand: choose a plan, send money by bank transfer or wallet outside Mooko, then submit the transaction ID (and optional proof) for a Mooko admin to verify. Nothing is charged online. Primary action: "Submit for verification".

|  |  |
|---|---|
| Arrives from | Settings → Plan & billing, "Upgrade plan" on any plan-limit notice, the trial / overdue banners on Home and in the top bar, subscription emails |
| Exits | "Settings" back link, `mailto:support@mooko.app` |

Every link on the page (390 and 1440 combined):

| Text | Goes to | Region | Opens |
|---|---|---|---|
| Dashboard home | /dashboard | other |  |
| Home | /dashboard | other |  |
| Menu | /dashboard/menu | other |  |
| QR & NFC | /dashboard/qr | other |  |
| Feedback 13 new | /dashboard/feedback | other |  |
| Orders | /dashboard/orders | other |  |
| Analytics | /dashboard/analytics | other |  |
| Loyalty | /dashboard/loyalty | other |  |
| Settings | /dashboard/settings | other |  |
| Page live | /b/cafe-praha | other | new tab |
| support@mooko.app | mailto:support@mooko.app | main |  |
| 9+ (13 unread) Feedback | /dashboard/feedback | other |  |

## 3. Layout

1. "Settings" back link, h1 "Plan & billing", "Your plan, payments, currency and country."
2. **Status card** (`TrialCard`, an h2 title and body; colour by state): trial = lime with sparkles icon, "<n> of 30 days left" bar and percentage; active = black with a lime badge icon and a soft lime glow; overdue / under review = amber; expired / suspended = red. Pills under it: "Status: <Free trial | Active | Payment due | Expired | Cancelled | Suspended>", the plan name, "Trial ends <date>" (trial), the price snapshot (when set).
3. **Steps** (numbered black circles with lime numbers, h2 each). While the plan is paid up and nothing is under review, all three sit closed inside one row "Renew or change your plan" (`<details>`):
   - **1 Choose a plan**: one card button per active plan (two columns from 640px) with name, price "PKR 1,499 / month", other intervals as "or …", description and feature ticks; the chosen card gets a black ring, lime tint and a check.
   - **2 How to pay**: one card per active payment method with a radio, name, provider, rows (Account holder, Bank, Account number, IBAN, Wallet number) each with a copy button, and instructions. No method: dashed note "Payment options are being set up. Check back shortly."
   - **3 Submit payment details** (white card): Billing interval chips (only when a plan has several), "Amount to pay" (read-only, filled from the plan), "Transaction / reference ID", "Payment date", "Payment proof (screenshot or PDF)" as a dashed drop box, "Notes (optional)", the black full-width "Submit for verification".
   - While a payment is pending or under review, steps 2-3 are replaced by the note "Your payment is being reviewed. You can submit a new payment once the review is finished."
4. **Payment history** (h2 with a receipt icon): rows "<amount> · <plan>", "<reference> · <date>[ · Rejected: <reason>]" and a status pill (Pending review, Under review, Approved, Rejected, Cancelled); empty: "No payments submitted yet. Payments you submit appear here with their review status."
5. **Currency and country** (h2): two locked boxes (Currency "PKR", Country "Pakistan") and "Locked so prices and reports stay consistent. To change them, email support@mooko.app."

The dashboard shell (sidebar, top bar with "Page live" / trial chips, bell and profile, phone tab bar) is described in `owner/dashboard.md` and `04-navigation.md`; this file covers the page inside it.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 1124px | none | sticky header 320×53px top 0px z30; fixed nav "Quick navigation" 320×54px bottom 0px z30 | [default-320.webp](../screenshots/owner/dashboard-settings-billing/default-320.webp) |
| 390px | 1016px | none | sticky header 390×53px top 0px z30; fixed nav "Quick navigation" 390×54px bottom 0px z30 | [default-390.webp](../screenshots/owner/dashboard-settings-billing/default-390.webp) |
| 768px | 1024px | none | sticky header 768×53px top 0px z30; fixed nav "Quick navigation" 768×54px bottom 0px z30 | [default-768.webp](../screenshots/owner/dashboard-settings-billing/default-768.webp) |
| 1440px | 900px | none | sticky aside 256×900px top 0px zauto; sticky div 1184×64px top 0px z30 | [default-1440.webp](../screenshots/owner/dashboard-settings-billing/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/53 | aside @0/900 |
| nav "Quick navigation" @790/54 | nav "Dashboard" @120/366 |
| main @53/963 | main @64/740 |
| section "Payment history" @480/156 | section "Payment history" @492/110 |
| section "Currency and country" @660/244 | section "Currency and country" @626/138 |

Text visible at 320 but not 1440: "9+", "unread)", "More".

Text visible at 1440 but not 320: "owner", "new", "Orders", "Analytics", "Loyalty", "Page live", "PO".

Header controls by width:

| Width | Items in order (w×h px) |
|---|---|
| 320px | Dashboard home → /dashboard (63×18) |
| 390px | Dashboard home → /dashboard (63×18) |
| 768px | Dashboard home → /dashboard (63×18) |
| 1440px | none |

## 4. Style

| Element | Sample | Font size/line-height weight | Colour | Background | Border | Radius | Padding | Shadow | Size at 390 |
|---|---|---|---|---|---|---|---|---|---|
| body | Caffé Praha Home Menu QR & NFC 9+ (13 un | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×1016 |
| main | Settings Plan & billing Your plan, payme | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 112px | none | 390×963 |
| h1 | Plan & billing | Plus Jakarta Sans 32px/35.2px 800 ls -0.96px (1440: 30px/37.5px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×35 |
| h2 | Your subscription is active. | Plus Jakarta Sans 18px/28px 700 ls -0.45px (1440: 20px/28px) | #FFFFFF (white / --card) | #000000 @0 (transparent) | none | 0px | 0px | none | 250×28 |
| bodyText | Your plan, payments, currency and countr | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×24 |
| mutedText | Your plan, payments, currency and countr | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×24 |
| textLink | support@mooko.app | Inter 15px/22px 500 (1440: 14px/20px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 151×19 |
| headerBar | Caffé Praha | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×53 |
| badge | Status: Active | Inter 13px/18px 600 (1440: 12px/16px) | #FFFFFF (white / --card) | #FFFFFF @0.1 (hard-coded) | none | 3.35544e+07px | 4px 10px | #FFFFFF @0.15 0px 0px 0px 1px, rgba(0, 0, 0, 0) 0px 0px 0px 0px | 108×26 |

Icons (lucide, rendered size, count at 390): layout-dashboard 24px ×1, utensils 24px ×1, qr-code 24px ×1, message-square-heart 24px ×1, ellipsis 24px ×1, chevron-left 16px ×1, badge-check 20px ×1, chevron-down 20px ×1, receipt-text 20px ×1, lock 16px ×2.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo-static.svg | 512x146 | 63x18 | "Mooko" | lazy |
| img | /logo/logo.svg |  | 0x0 | "Mooko" | lazy |
| img | https://res.cloudinary.com/zd63ua5u/image/upload/f_auto,q_auto,c_fill,w_72,h_72,g_auto/v1796484336/mooko/restaurants/d9b | 72x72 | 0x0 | "" (decorative) |  |

Motion at 390 (computed after load): `div.rise.mb-6.flex` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1; `section.rise.relative.overflow-hidden` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.07s. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (8); color, background-color, border-color, outline-color, text-d 0.2s cubic-bezier(0.4, 0, 0.2, 1) (5); transform, translate, scale, rotate 0.15s cubic-bezier(0.4, 0, 0.2, 1) (1). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- Caffé Praha

**main**

- Settings
- Plan & billing
- Your plan, payments, currency and country.
- Your subscription is active.
- Growth · No expiry (grandfathered account).
- Status: Active
- Growth
- Renew or change your plan
- Payment history
- No payments submitted yet. Payments you submit appear here with their review status.
- Currency and country
- Currency
- PKR
- Country
- Pakistan
- Locked so prices and reports stay consistent. To change them, email support@mooko.app.

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- Choose a plan
- Pick a plan to see the exact amount to pay.
- Starter
- PKR 1,499 / month
- One location: profile, menu, QR/NFC, feedback.
- PKR 2,999 / month
- Multiple branches and larger menus.
- How to pay
- Send the amount by bank transfer or mobile wallet, then keep the transaction ID.
- Payment options are being set up. Check back shortly.
- Submit payment details
- We verify it and activate your plan, usually within one working day.
- Amount to pay
- Transaction / reference ID
- Payment date
- Payment proof (screenshot or PDF)
- Choose a file
- JPG, PNG, WebP or PDF. Optional, but speeds up review.
- Notes (optional)
- Submit for verification
- Only the owner manages billing.
- manager
- PM
- Bc Cafe
- Your Mooko free trial is active.
- 18 days remaining · Trial ends 16 Jan 2027.
- 18
- of
- 30
- days left
- 60
- Free trial
- Trial ends
- 16 Jan 2027
- Free trial: 18 days left
- B1
- Spec test bank transfer
- Bank transfer
- Account holder
- Spec Test Account
- Bank
- Test Bank
- Account number
- 0000000000000
- IBAN
- PK00TEST0000000000000000
- Invented local test method.
- Your payment is being reviewed.
- We'll activate your subscription as soon as it's verified. You can submit a new payment only after r
- Your payment is being reviewed. You can submit a new payment once the review is finished.
- PKR 1,499
- SPEC-TEST-0002
- 29 Dec 2026
- Pending review
- Payment under review
- SPEC-TEST-0001
- · Rejected: Reference not found (spec test)
- Rejected
- Starter · Paid through 18 Jan 2027.
- Next: Upload your logo
- Your payment is overdue.
- Your page stays online until 3 Jan 2027. Submit your payment below to avoid any interruption.
- Your Mooko subscription has expired.
- Choose a plan and submit your payment to bring your restaurant experience back online.
- Expired
- Page offline: plan ended
- Your subscription is suspended.
- Your page is offline and guests see a 'temporarily unavailable' message. Submit a payment below or c
- Suspended
- No restaurant yet.
- SN

**aria-labels**: `a: Dashboard home`, `nav: Quick navigation`, `a: Dashboard home`, `nav: Dashboard`, `ul: Status`, `button: 13 new feedback`, `button: Account menu`, `svg: Locked`, `svg: Locked`, `section: Notifications alt+T`

**Alt texts**: "Mooko", "Mooko", ""

**Placeholders**: amount: Choose a plan above; reference: e.g. TID-123456789; note: Anything the reviewer should know

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Dashboard home | link | header | always | navigates to `/dashboard` | 63×18 | 92×24 |
| Home | link | other | always | navigates to `/dashboard` | 75×49 | 231×44 |
| Menu | link | other | always | navigates to `/dashboard/menu` | 75×49 | 231×44 |
| QR & NFC | link | other | always | navigates to `/dashboard/qr` | 75×49 | 231×44 |
| 9+ (13 unread) Feedback | link | other | always | navigates to `/dashboard/feedback` | 75×49 | hidden |
| More | button | other | always |  | 75×49 | hidden |
| Settings | link | main | always | navigates to `/dashboard/settings` | 87×44 | 231×44 |
| Renew or change your plan | disclosure (summary) | main | always | `<details>` disclosure: toggles the answer below it | 348×56 | 1118×56 |
| amount | input (text) | main | always |  | 274×44 | 1028×44 |
| reference | input (text) | main | always |  | 274×44 | 1028×44 |
| paymentDate | input (date) | main | always |  | 274×44 | 224×44 |
| proof | input (file) | main | always |  | 1×1 | 1×1 |
| support@mooko.app | link | main | always | `mailto:support@mooko.app` | 151×19 | 141×17 |
| Feedback 13 new | link | other | 1440 only | navigates to `/dashboard/feedback` | hidden | 231×44 |
| Orders | link | other | 1440 only | navigates to `/dashboard/orders` | hidden | 231×44 |
| Analytics | link | other | 1440 only | navigates to `/dashboard/analytics` | hidden | 231×44 |
| Loyalty | link | other | 1440 only | navigates to `/dashboard/loyalty` | hidden | 231×44 |
| Page live | link | other | 1440 only | navigates to `/b/cafe-praha` | hidden | 107×36 |
| 13 | button | other | 1440 only |  | hidden | 44×44 |
| PO | button | other | 1440 only |  | hidden | 44×44 |

Role required: owner. Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

**Submit payment details** (client form, `billing-client.tsx:122-197`; the server re-checks with `paymentSchema` and the RPC):

| Field | Type | Rules | Error |
|---|---|---|---|
| Plan | card buttons | required | "Choose a plan." (form error) |
| Payment method (`method`) | radio per method; the first is preselected | required | "Choose a payment method." |
| Billing (`interval`) | radio chips, only for plans with more than one price | monthly, yearly or one-time | "That billing option isn't available for this plan." |
| Amount to pay (`amount`) | read-only, placeholder "Choose a plan above" | must equal the plan price (server) | "The amount must match the plan price exactly." |
| Transaction / reference ID (`reference`) | text, placeholder "e.g. TID-123456789", required | 3-120 characters, unique | "Enter the transaction/reference ID." / "This transaction reference was already submitted." |
| Payment date (`paymentDate`) | date | optional, YYYY-MM-DD | "Pick the payment date." |
| Payment proof (`proof`) | file, `.jpg .jpeg .png .webp .pdf` | optional | the upload route's error, else "Upload failed. Try again." |
| Notes (optional) (`note`) | textarea, placeholder "Anything the reviewer should know" | up to 1,000 characters | — |

Other server refusals (`SUBMIT_ERRORS`): "This payment method doesn't accept this plan's currency. Choose another method.", "This plan can't be purchased. Choose another plan.", "This plan is no longer available. Refresh and choose again.", "This payment method is no longer available. Refresh and choose again.", "You already have a payment under review. Wait for the result before submitting again.", "Only the restaurant owner can submit payments." A method in another currency shows inline: "<method> accepts <currency>; this plan is billed in <currency>. Choose another method." The button reads "Uploading proof…" then "Submitting…" while busy. Browser: with Starter chosen and no reference, "Enter the transaction/reference ID." under the field (state reference-missing; nothing sent).

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /dashboard/settings/billing | Plan & billing | [default-320.webp](../screenshots/owner/dashboard-settings-billing/default-320.webp), [default-390.webp](../screenshots/owner/dashboard-settings-billing/default-390.webp), [default-768.webp](../screenshots/owner/dashboard-settings-billing/default-768.webp), [default-1440.webp](../screenshots/owner/dashboard-settings-billing/default-1440.webp) |
| renew-open | 390, 1440 | 200 /dashboard/settings/billing | Plan & billing | [renew-open-390.webp](../screenshots/owner/dashboard-settings-billing/renew-open-390.webp), [renew-open-1440.webp](../screenshots/owner/dashboard-settings-billing/renew-open-1440.webp) |
| manager | 390, 1440 | 200 /dashboard/settings/billing | Plan & billing | [manager-390.webp](../screenshots/owner/dashboard-settings-billing/manager-390.webp), [manager-1440.webp](../screenshots/owner/dashboard-settings-billing/manager-1440.webp) |
| trial | 320, 390, 1440 | 200 /dashboard/settings/billing | Plan & billing | [trial-320.webp](../screenshots/owner/dashboard-settings-billing/trial-320.webp), [trial-390.webp](../screenshots/owner/dashboard-settings-billing/trial-390.webp), [trial-1440.webp](../screenshots/owner/dashboard-settings-billing/trial-1440.webp) |
| trial-with-method | 390, 1440 | 200 /dashboard/settings/billing | Plan & billing | [trial-with-method-390.webp](../screenshots/owner/dashboard-settings-billing/trial-with-method-390.webp), [trial-with-method-1440.webp](../screenshots/owner/dashboard-settings-billing/trial-with-method-1440.webp) |
| plan-chosen | 390, 1440 | 200 /dashboard/settings/billing (chose Starter (nothing submitted)) | Plan & billing | [plan-chosen-390.webp](../screenshots/owner/dashboard-settings-billing/plan-chosen-390.webp), [plan-chosen-1440.webp](../screenshots/owner/dashboard-settings-billing/plan-chosen-1440.webp) |
| reference-missing | 390, 1440 | 200 /dashboard/settings/billing (chose Starter and pressed Submit with no reference (client check, nothing sent)) | Plan & billing | [reference-missing-390.webp](../screenshots/owner/dashboard-settings-billing/reference-missing-390.webp), [reference-missing-1440.webp](../screenshots/owner/dashboard-settings-billing/reference-missing-1440.webp) |
| payment-pending | 390, 1440 | 200 /dashboard/settings/billing | Plan & billing | [payment-pending-390.webp](../screenshots/owner/dashboard-settings-billing/payment-pending-390.webp), [payment-pending-1440.webp](../screenshots/owner/dashboard-settings-billing/payment-pending-1440.webp) |
| payment-rejected | 390, 1440 | 200 /dashboard/settings/billing | Plan & billing | [payment-rejected-390.webp](../screenshots/owner/dashboard-settings-billing/payment-rejected-390.webp), [payment-rejected-1440.webp](../screenshots/owner/dashboard-settings-billing/payment-rejected-1440.webp) |
| paid-through | 390, 1440 | 200 /dashboard/settings/billing | Plan & billing | [paid-through-390.webp](../screenshots/owner/dashboard-settings-billing/paid-through-390.webp), [paid-through-1440.webp](../screenshots/owner/dashboard-settings-billing/paid-through-1440.webp) |
| overdue | 390, 1440 | 200 /dashboard/settings/billing | Plan & billing | [overdue-390.webp](../screenshots/owner/dashboard-settings-billing/overdue-390.webp), [overdue-1440.webp](../screenshots/owner/dashboard-settings-billing/overdue-1440.webp) |
| expired | 390, 1440 | 200 /dashboard/settings/billing | Plan & billing | [expired-390.webp](../screenshots/owner/dashboard-settings-billing/expired-390.webp), [expired-1440.webp](../screenshots/owner/dashboard-settings-billing/expired-1440.webp) |
| suspended | 390, 1440 | 200 /dashboard/settings/billing | Plan & billing | [suspended-390.webp](../screenshots/owner/dashboard-settings-billing/suspended-390.webp), [suspended-1440.webp](../screenshots/owner/dashboard-settings-billing/suspended-1440.webp) |
| no-restaurant | 390, 1440 | 200 /dashboard/settings/billing | Plan & billing | [no-restaurant-390.webp](../screenshots/owner/dashboard-settings-billing/no-restaurant-390.webp), [no-restaurant-1440.webp](../screenshots/owner/dashboard-settings-billing/no-restaurant-1440.webp) |
| flags-off | 390, 1440 | 200 /dashboard/settings/billing | Plan & billing | [flags-off-390.webp](../screenshots/owner/dashboard-settings-billing/flags-off-390.webp), [flags-off-1440.webp](../screenshots/owner/dashboard-settings-billing/flags-off-1440.webp) |

| State | What shows | Source |
|---|---|---|
| grandfathered (Caffé Praha) | black card "Your subscription is active." / "Growth · No expiry (grandfathered account).", steps folded under "Renew or change your plan" (default; opened in state renew-open) | browser |
| free trial, no payment method | lime card "Your Mooko free trial is active." / "19 days remaining · Trial ends 16 Jan 2027.", "19 of 30 days left" 63%; step 2 "Payment options are being set up. Check back shortly." (state trial) | browser |
| free trial with a method | an invented local method "Spec test bank transfer" with four copy rows (state trial-with-method) | browser |
| plan chosen | Starter card ringed, Amount to pay "PKR 1,499" (state plan-chosen) | browser |
| reference missing | state reference-missing | browser |
| payment under review | amber card "Your payment is being reviewed." / "We'll activate your subscription as soon as it's verified. You can submit a new payment only after review."; steps 2-3 replaced by the review note; history row "PKR 1,499 · Starter" with "Pending review" (state payment-pending) | browser |
| payment rejected | history row "… · Rejected: Reference not found (spec test)" with a red "Rejected" pill; the form stays open (state payment-rejected) | browser |
| paid up | "Starter · Paid through 18 Jan 2027.", pills Active / Starter / PKR 1,499, steps folded (state paid-through) | browser |
| overdue (in the 7-day grace) | amber "Your payment is overdue." / "Your page stays online until 3 Jan 2027. Submit your payment below to avoid any interruption." (state overdue) | browser |
| expired | red "Your Mooko subscription has expired." / "Choose a plan and submit your payment to bring your restaurant experience back online." (state expired) | browser |
| suspended | red "Your subscription is suspended." / "Your page is offline and guests see a 'temporarily unavailable' message. Submit a payment below or contact us to reactivate." (state suspended) | browser |
| no plans configured | "Plans are being set up. Check back shortly." (not rendered: local plans exist) | code `billing-client.tsx:205-208` |
| manager | "Only the owner manages billing." under the header (state manager) | browser |
| no restaurant | "No restaurant yet." (state no-restaurant) | browser |
| flags off | same page (state flags-off) | browser |

### Tabs, dialogs, sheets, menus and confirmations

Each one below is its own entry. Copy is verbatim; `<…>` marks a value that changes.

#### Disclosure: Renew or change your plan

| Item | Value |
|---|---|
| Kind | `<details>` row |
| Opened by | paid-up states |
| Title | "Renew or change your plan" |
| Text | steps 1-3 inside |
| Fields | none |
| Buttons | none |
| Result | expands in place; chevron turns |
| Roles | owner |
| Evidence | browser: [renew-open-390](../screenshots/owner/dashboard-settings-billing/renew-open-390.webp), [renew-open-1440](../screenshots/owner/dashboard-settings-billing/renew-open-1440.webp) |

## 9. Data in

`getBillingData`: `restaurant_subscriptions` (+ plan name), `subscription_payments` (+ plan and method names) for the restaurant, active `plans` and `payment_methods` in `sort_order`, and the server time `now`; `getRestaurant` for currency and country. Local data for the states: one invented payment method and one invented payment row at a time, deleted after each capture; subscription dates on Bc Cafe changed and restored.

## 10. Data out and side effects

- `submitPaymentAction` → RPC `submit_payment` inserts a `subscription_payments` row with status pending; the subscription is never activated here (an admin approves it in Super Admin → Payments). Then a confirmation email to the owner and an alert to platform admins (deduplicated by payment id; not sent locally).
- Proof files go to a private storage bucket through `/api/payments/proof` (see `api/api-payments-proof.md`, Step 10).
- Nothing was submitted in this capture.

## 11. Roles

Owner only. Managers and other roles see one line instead of the page (browser); the action and the RPC refuse them again ("Only the restaurant owner can submit payments.").

## 12. Accessibility

Heading order (390): h1 "Plan & billing" → h2 "Your subscription is active." → h2 "Choose a plan" (not visible) → h2 "How to pay" (not visible) → h2 "Submit payment details" (not visible) → h2 "Payment history" → h2 "Currency and country".

Landmarks: header, nav "Quick navigation", main, section "Payment history", section "Currency and country".

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | Dashboard home | outline 1px #111111 @0.5 |
| 2 | a | Home | outline 1px #111111 @0.5 |
| 3 | a | Menu | outline 1px #111111 @0.5 |
| 4 | a | QR & NFC | outline 1px #111111 @0.5 |
| 5 | a | 9+ (13 unread) Feedback | outline 1px #111111 @0.5 |
| 6 | button | More | outline 1px #111111 @0.5 |
| 7 | a | Settings | outline 1px #111111 @0.5 |
| 8 | summary | Renew or change your plan | outline 1px #111111 @0.5 |
| 9 | a | support@mooko.app | outline 1px #111111 @0.5 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 500 | Settings | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | Your plan, payments, currency and country. | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 400 | Locked so prices and reports stay consistent. To c | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 12px / 600 | Home | 6 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | No payments submitted yet. Payments you submit app | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 400 | Currency | 2 |
| 9.43 | yes | #B7B7B7 (hard-coded) | #111111 (brand black / --foreground) | 15px / 400 | Growth · No expiry (grandfathered account). | 1 |
| 14.49 | yes | #FFFFFF (white / --card) | #292929 (hard-coded) | 13px / 600 | Status: Active | 2 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 17px / 700 | Caffé Praha | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 32px / 800 | Plan & billing | 1 |

Controls under 44px in either dimension at 390: "Dashboard home" 63×18, "proof" 1×1, "support@mooko.app" 151×19 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

Only the local database was changed for states, and every change was put back after its capture (invented rows marked "Spec test" or "SPEC-TEST-"). Nothing was saved through the page: forms were filled and checked on the client, dialogs were opened and closed without confirming, and "Sign out of all devices" and "Email me a code" were never pressed.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 448 ms on p "No payments submitted yet. Payments you submit appear here w"; 1440px 380 ms on p "Locked so prices and reports stay consistent. To change them".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 0sr43olfo6l6t.js 35, 030f994j92nzr.js 31, 0r6457oxkpmpf.js 16, 3l7xyu20gtf0k.js 13, 2cx_0_gug3yww.js 11.

## 14. Tests

`tests/e2e/billing.spec.ts`, `tests/e2e/subscription-lifecycle.spec.ts`, `tests/unit/subscriptions.test.ts`, `supabase/tests/subscriptions_smoke.sql`.

## 15. Known issues and open questions

- With no payment method set up, steps 3 and "Submit for verification" still show and are enabled, though the form can never succeed (browser, state trial).
- While a payment is under review, the plan cards in step 1 stay clickable but the form they feed is gone (browser, state payment-pending).
- The active card for Caffé Praha says "No expiry (grandfathered account).": internal wording shown to an owner (browser, default).
- The Payment date field follows the browser's locale ("mm/dd/yyyy" in the local Chromium), while every other date on the page is written "16 Jan 2027" (browser).
