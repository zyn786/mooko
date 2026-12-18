# My profile (member)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/me` | member | complete | 2026-12-18 | all V2 flags on (port 3100); requires `V2_CUSTOMERS`; the card list also needs `V2_LOYALTY` | anonymous; local test guests Hina (no cards), the member state (one card), Ayesha (three cards, one paused, reward ready), Bilal (verified, reward ready, then redeemed) |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/me/page.tsx`; components `src/features/customers/components/*` and `src/features/loyalty/components/wallet-list.tsx` | code |
| Who can open it | anyone; content depends on the `mooko_customer` cookie | code |
| Flags | `V2_CUSTOMERS` off → 404 (`page.tsx:30`; browser flags-off: status 404). `V2_LOYALTY` off → no card list (`page.tsx:66`) | code, browser |
| Metadata | title "My profile", noindex nofollow | code, browser |
| Cache | per request (`connection()`); service worker never caches it (private prefix `/me`) | code `page.tsx:54`, 09-pwa-and-caching.md |
| Title | "My profile · Mooko" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

The guest's own Mooko profile: create it, fill in name, email and birthday, verify WhatsApp, see every loyalty card, delete everything. Primary action without a profile: "Create my profile"; with one: open a card.

|  |  |
|---|---|
| Arrives from | "My profile" link on a card page; "add your email address" links on cards and orders; "confirm your WhatsApp number" link on a card with a reward |
| Exits | a card row → `/me/card/<slug>`; "How we use your data" → `/privacy#customer-profiles`; "Open WhatsApp" (new tab, only when a WhatsApp provider is set up) |

Every link on the page (390 and 1440 combined):

| Text | Goes to | Region | Opens |
|---|---|---|---|
| How we use your data | /privacy#customer-profiles | main |  |

## 3. Layout

Logo header (no navigation). **Without a profile**: one card with a lime user icon, h1 "Your Mooko profile", two paragraphs and "Create my profile". **With a profile**: phones and tablets one column; from 1024px two equal columns (left: greeting and progress, card list; right: details, WhatsApp, delete).

- **Greeting card**: h1 "Hi, <name>" or "Your profile" when no name; "Profile progress" list of four steps with lime check circles for done steps: Profile created, Name added, WhatsApp verified, Email and birthday added (screen readers hear "(done)" or "(not yet)").
- **Your loyalty cards** (only with at least one card): one row per café, 56px tall: café name, "<n> of <m> stamps · <reward>" (prefixed "Paused · " when the café paused its card), a lime "<n>" gift badge when rewards are ready (screen reader: "<n> reward(s) ready"), chevron.
- **Your details**: form (below).
- **WhatsApp number**: shown only when a WhatsApp provider is configured or the number is already verified: "<number> verified" with a green check, or the verify flow.
- **Delete profile**: "Erases everything above on every browser you used. Restaurants never see your profile." and "Delete my profile".

**How a member is identified.** There is no login. "Create my profile" (or "Get my card") sets one cookie, `mooko_customer`: a 32-byte random secret, base64url, `httpOnly`, `sameSite=lax`, `secure` in production, max age 400 days (`src/lib/engines/identity/customer.ts:3-12`, `customers-server.ts:91-111`, `device.ts` `DEVICE_COOKIE_MAX_AGE`). The database keeps only its SHA-256 in `customer_devices.secret_hash`; every read and write goes through service-role RPCs keyed by that hash (`customer_get`, `customer_update_profile`, `loyalty_wallet`, `loyalty_card_view`), so a request can only reach its own profile. Nothing else is kept in the browser (no localStorage).

**What is lost when the cookie is cleared** (or the 400 days pass, or another browser is used): this browser can no longer reach the profile, its cards or rewards; the page shows "Your Mooko profile" with "Create my profile" again. The data stays in the database. The only way back is WhatsApp: when a guest on a new profile verifies a number that already belongs to a verified profile, `customer_complete_verification` moves the new browser onto the older profile and merges the new one into it (`supabase/migrations/20261216140000_v2_customers.sql:461-487`); loyalty moves stamps and rewards on `customer.merged` (`20261216150100_v2_loyalty.sql:816`). A guest who never verified cannot recover a lost profile.

**Signing out.** There is no sign-out control. The only controls are "Delete my profile" (below) or clearing the browser's cookies.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 844px | none | none | [default-320.webp](../screenshots/member/me/default-320.webp) |
| 390px | 844px | none | none | [default-390.webp](../screenshots/member/me/default-390.webp) |
| 768px | 1024px | none | none | [default-768.webp](../screenshots/member/me/default-768.webp) |
| 1440px | 900px | none | none | [default-1440.webp](../screenshots/member/me/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/54 | header @0/54 |
| main @54/450 | main @54/354 |

## 4. Style

| Element | Sample | Font size/line-height weight | Colour | Background | Border | Radius | Padding | Shadow | Size at 390 |
|---|---|---|---|---|---|---|---|---|---|
| body | Your Mooko profile Keep your name, Whats | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×844 |
| main | Your Mooko profile Keep your name, Whats | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 8px 20px 40px | none | 390×450 |
| h1 | Your Mooko profile | Plus Jakarta Sans 24px/32px 700 ls -0.6px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 300×32 |
| bodyText | Keep your name, WhatsApp number and birt | Inter 15px/22px 400 (1440: 14px/20px) | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 300×88 |
| mutedText | Keep your name, WhatsApp number and birt | Inter 15px/22px 400 (1440: 14px/20px) | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 300×88 |
| primaryButton | Create my profile | Inter 16px/24px 600 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 12px | 8px 16px | none | 300×48 |
| textLink | How we use your data | Inter 15px/22px 500 (1440: 14px/20px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 270×41 |
| headerBar |  | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 16px 20px | none | 390×54 |

Icons (lucide, rendered size, count at 390): user-round 24px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo.svg | 512x146 | 77x22 | "Mooko" | lazy |

Motion at 390 (computed after load): no running CSS animations. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (1). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**



**main**

- Your Mooko profile
- Keep your name, WhatsApp number and birthday in one place for the restaurants you visit on Mooko. It's optional, and you can delete it at any time.
- Creating it saves one cookie on this browser so we recognise you next time. No ads, no tracking. How we use your data
- Create my profile

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- Hi, Hina
- Profile created
- (done)
- Name added
- WhatsApp verified
- (not yet)
- Email and birthday added
- Your details
- Name
- Email (optional)
- Birthday (optional)
- Day
- Month
- Day and month only, never the year.
- Save
- Delete profile
- Erases everything above on every browser you used. Restaurants never see your profile.
- Delete my profile
- Your profile
- Your loyalty cards
- Caffé Praha
- of
- stamps ·
- Free cappuccino
- Hi, Ayesha
- reward
- ready
- Bc Cafe
- Paused ·
- Free chai
- Chai Adda
- Free Kashmiri Chai
- Hi, Bilal
- WhatsApp number
- <phone>
- verified
- Enter your name.
- Delete your profile?
- Your name, WhatsApp number, email, birthday and choices are erased on every browser you used. This c
- Keep it
- Delete
- Error 404
- Page not found
- This link doesn't go anywhere. It may have been mistyped, or the page has moved.
- Go to
- Owner dashboard
- Your profile was deleted.

**aria-labels**: `section: Notifications alt+T`

**Alt texts**: "Mooko"

**Placeholders**: none

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| How we use your data | link | main | always | → `/privacy#customer-profiles` | 270×41 | 148×17 |
| Create my profile | button | main | always | `createCustomerProfileAction`: rate limit 30 per hour per IP ("Too many new profiles from this network. Please try again later."), RPC `customer_create`, sets the cookie; page refreshes into the profile view | 300×48 | 148×48 |

Role required: none (anonymous). Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

**Your details** (`profile-form.tsx`, server `customerProfileSchema` in `src/features/customers/schemas.ts`; `noValidate`, errors from the server):

| Field | Label | Type | Required | Rule and message | Max |
|---|---|---|---|---|---|
| `name` | Name | text, `autocomplete=name` | yes | trimmed; "Enter your name."; "Use 60 characters or fewer." | 60 |
| `email` | Email (optional) | email | no | empty or a valid email (`emailSchema`) | 254 |
| birthday | Birthday (optional): Day select (1-31) and Month select (January-December); hint "Day and month only, never the year." | 2 selects | no | both or neither: "Choose both the day and the month, or neither."; "That day doesn't exist in this month." (29 February allowed) | — |

First error also shows as an error toast; success toast "Saved.". **WhatsApp verify**: no fields; the guest sends the prefilled text "Mooko code: <code>" to Mooko's number; Meta's webhook completes it; Mooko never replies (CLAUDE.md). Expired: "That code expired before we got your message. Get a new one."

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /me | Your Mooko profile | [default-320.webp](../screenshots/member/me/default-320.webp), [default-390.webp](../screenshots/member/me/default-390.webp), [default-768.webp](../screenshots/member/me/default-768.webp), [default-1440.webp](../screenshots/member/me/default-1440.webp) |
| no-cards | 390, 1440 | 200 /me | Hi, Hina | [no-cards-390.webp](../screenshots/member/me/no-cards-390.webp), [no-cards-1440.webp](../screenshots/member/me/no-cards-1440.webp) |
| one-card | 390, 1440 | 200 /me | Your profile | [one-card-390.webp](../screenshots/member/me/one-card-390.webp), [one-card-1440.webp](../screenshots/member/me/one-card-1440.webp) |
| several-cards | 390, 1440 | 200 /me | Hi, Ayesha | [several-cards-390.webp](../screenshots/member/me/several-cards-390.webp), [several-cards-1440.webp](../screenshots/member/me/several-cards-1440.webp) |
| verified-reward-ready | 390, 1440 | 200 /me | Hi, Bilal | [verified-reward-ready-390.webp](../screenshots/member/me/verified-reward-ready-390.webp), [verified-reward-ready-1440.webp](../screenshots/member/me/verified-reward-ready-1440.webp) |
| name-error | 390, 1440 | 200 /me | Hi, Hina | [name-error-390.webp](../screenshots/member/me/name-error-390.webp), [name-error-1440.webp](../screenshots/member/me/name-error-1440.webp) |
| delete-dialog | 390, 1440 | 200 /me | Hi, Hina | [delete-dialog-390.webp](../screenshots/member/me/delete-dialog-390.webp), [delete-dialog-1440.webp](../screenshots/member/me/delete-dialog-1440.webp) |
| flags-off | 390, 1440 | 404 /me | Page not found | [flags-off-390.webp](../screenshots/member/me/flags-off-390.webp), [flags-off-1440.webp](../screenshots/member/me/flags-off-1440.webp) |
| deleted | 390 | 200 /me (confirmed Delete in the dialog (local test guest)) | Your Mooko profile | [deleted-390.webp](../screenshots/member/me/deleted-390.webp) |
| redeemed | 390, 1440 | 200 /me | Hi, Bilal | [redeemed-390.webp](../screenshots/member/me/redeemed-390.webp), [redeemed-1440.webp](../screenshots/member/me/redeemed-1440.webp) |

| State | What shows | Source |
|---|---|---|
| no profile (anonymous) | "Your Mooko profile" + "Create my profile" (default) | browser |
| profile, no cards | greeting, progress (1-2 steps done), details, delete; no card list (state no-cards) | browser |
| one card | state one-card (member state, no name: h1 "Your profile") | browser |
| several cards | three rows, one "Paused · ", one gift badge (state several-cards) | browser |
| reward ready, verified | WhatsApp section "<phone> verified", 3 of 4 steps done (state verified-reward-ready; verification set in the local database, see Known issues) | browser |
| after a redeem | badge gone; row "0 of 8 stamps · Free cappuccino" (state redeemed) | browser |
| validation error | "Enter your name." under Name (state name-error) | browser |
| delete dialog | state delete-dialog | browser |
| deleted | back to "Your Mooko profile", toast "Your profile was deleted." (state deleted) | browser |
| WhatsApp verification pending / expired | not rendered: no WhatsApp provider locally, so the section is hidden for unverified guests (`page.tsx:114`) | code |
| loading | two grey blocks (`ProfileSkeleton`) | code |
| offline | not cached; offline navigation shows `/offline` | code |
| flag off | 404 (state flags-off) | browser |

## 9. Data in

`getCurrentCustomer()` → RPC `customer_get(p_secret_hash)` (name, email, birthday, WhatsApp, stage); `isWhatsAppConfigured()`; `getWallet(customer.id)` → RPC `loyalty_wallet` (per café: slug, name, stamps, stamps required, reward label, programme status, rewards ready).

## 10. Data out and side effects

Create: `customer_create` + cookie. Save: `customer_update_profile`. Verify: `customer_start_verification` (stores the code's hash), status polling `customer_verification_status`. "Delete my profile" → dialog "Delete your profile?" / "Your name, WhatsApp number, email, birthday and choices are erased on every browser you used. This can't be undone." / "Keep it" / "Delete". RPC `customer_delete` revokes every consent (publishing `consent.changed`), deletes verification requests and **all** devices of the profile, blanks name, number, email and birthday and sets `deleted_at`; the row stays so other engines' references hold (`20261216140000_v2_customers.sql:238-267`). Toast "Your profile was deleted."; the page returns to "Your Mooko profile" (state deleted). Loyalty cards and the ledger are not deleted; they stay attached to the emptied row.

## 11. Roles

Only the browser holding the cookie. Owners, managers and Super Admin never see this page or the profile ("Restaurants never see your profile.").

## 12. Accessibility

Heading order (390): h1 "Your Mooko profile".

Landmarks: header, main.

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | How we use your data | outline 1px #111111 @0.5 |
| 2 | button | Create my profile | shadow #111111 @0.5 0px 0px 0px 3px, |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | Keep your name, WhatsApp number and birthday in on | 2 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 24px / 700 | Your Mooko profile | 1 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 15px / 500 | How we use your data | 1 |
| 18.88 | yes | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 16px / 600 | Create my profile | 1 |

Controls under 44px in either dimension at 390: "How we use your data" 270×41 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 172 ms on p "Keep your name, WhatsApp number and birthday in one place fo"; 1440px 372 ms on p "Creating it saves one cookie on this browser so we recognise".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 0sr43olfo6l6t.js 35, 29f-0ek93s6-4.js 28, 3gd202kmygwbk.js 27, 0htpvy5y2d1kq.js 17, 3l7xyu20gtf0k.js 13.

## 14. Tests

`tests/unit/customers.test.ts`, `supabase/tests/customers_smoke.sql`, `supabase/tests/loyalty_smoke.sql` (wallet), `supabase/tests/rls_tenant_matrix.sql`. No e2e test opens `/me`.

## 15. Known issues and open questions

- There is no sign-out; a guest on a shared phone can only delete the profile or clear cookies.
- A guest who never verified WhatsApp loses the profile, cards and rewards for good when the cookie is cleared or expires (400 days); nothing on the page says so.
- Deleting the profile keeps the loyalty cards and ledger rows attached to the emptied customer row (by design, `customer_delete` comment), while the dialog says everything is erased.
- Redeemed rewards leave no trace on this page; a guest cannot see past rewards.
- Local verification note: the verified states used a test guest whose WhatsApp number and `verified_at` were written directly in the local database, because no WhatsApp provider is configured locally.
