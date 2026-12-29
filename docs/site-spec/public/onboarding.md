# Set up your restaurant (registration step 2)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/onboarding` | public | complete | 2026-12-18 | all V2 flags on (port 3100) | new account with no restaurant; also signed out and owner |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/onboarding/page.tsx` | code |
| Layout | `src/components/auth/auth-shell.tsx` `AuthShell` (a second, older auth shell: logo, h1, description; no points, no step label) | code |
| Who can open it | any signed-in user (`requireUser("/onboarding")`, `page.tsx:28`); signed out → `/login?next=%2Fonboarding` (browser state signed-out; over HTTP the answer is 200 with a streamed `NEXT_REDIRECT` and a 1-second meta refresh, not a 307, because the proxy does not guard this path, Step 12); counter-staff accounts → `/staff` | code, browser |
| Redirects out | success → `/dashboard?welcome=1` and the active-restaurant cookie (`features/onboarding/actions.ts:123-130`) | code |
| Title | "Set up your restaurant · Mooko" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

Create the owner's restaurant with a 30-day trial. Primary action: "Create my restaurant".

|  |  |
|---|---|
| Arrives from | `/auth/verify` after registration (pending next `/onboarding`) |
| Exits | `/dashboard?welcome=1`; "Go to your dashboard" in the waiting state |

Every link on the page (390 and 1440 combined):

| Text | Goes to | Region | Opens |
|---|---|---|---|
| Mooko home | / | main |  |

## 3. Layout

Description line "Step 2 of 2 · The basics for your Mooko page. Your 30-day free trial starts right away; add your menu, Wi-Fi, photos and hours next." City and phone sit side by side from 640px (`sm:grid-cols-2`), stacked below. Form streams in with a four-bar skeleton (`page.tsx:55-63`).

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 906px | none | none | [default-320.webp](../screenshots/public/onboarding/default-320.webp) |
| 390px | 847px | none | none | [default-390.webp](../screenshots/public/onboarding/default-390.webp) |
| 768px | 1024px | none | none | [default-768.webp](../screenshots/public/onboarding/default-768.webp) |
| 1440px | 900px | none | none | [default-1440.webp](../screenshots/public/onboarding/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| main @0/847 | main @0/900 |

## 4. Style

| Element | Sample | Font size/line-height weight | Colour | Background | Border | Radius | Padding | Shadow | Size at 390 |
|---|---|---|---|---|---|---|---|---|---|
| body | Set up your restaurant Step 2 of 2 · The | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×847 |
| main | Set up your restaurant Step 2 of 2 · The | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px 20px 16px | none | 390×847 |
| h1 | Set up your restaurant | Plus Jakarta Sans 32px/35.2px 800 ls -0.96px (1440: 30px/37.5px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×35 |
| bodyText | Step 2 of 2 · The basics for your Mooko | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×72 |
| mutedText | Step 2 of 2 · The basics for your Mooko | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×72 |
| primaryButton | Create my restaurant | Inter 16px/24px 600 | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 12px | 0px 24px | none | 350×48 |
| input | Cafe Baklava | Inter 16px/24px 400 (1440: 14px/21px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #D4D4CE (--input) | 12px | 4px 12px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 350×48 |
| select | Choose one Café Coffee shop Restaurant B | Inter 16px/normal 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #D4D4CE (--input) | 8px | 0px 12px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 350×48 |
| label | Restaurant name | Inter 15px/15px 500 (1440: 14px/14px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×15 |

Icons (lucide, rendered size, count at 390): none.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo.svg | 512x146 | 84x24 | "Mooko" | lazy |

Motion at 390 (computed after load): no running CSS animations. Transitions: color, box-shadow 0.15s cubic-bezier(0.4, 0, 0.2, 1) (5); opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (1). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**main**

- Set up your restaurant
- Step 2 of 2 · The basics for your Mooko page. Your 30-day free trial starts right away; add your menu, Wi-Fi, photos and hours next.
- Restaurant name
- Web address
- mooko.app/b/your-restaurant
- Type of business (optional)
- Choose one
- Café
- Coffee shop
- Restaurant
- Bakery
- Fast food
- Dessert shop
- Other hospitality
- City
- Phone (optional)
- Address (optional)
- Create my restaurant

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- Enter your restaurant's name.
- Use 3–48 lowercase letters, numbers and single hyphens (some words are reserved).
- Enter your city.
- mooko.app/b/lantern-lane-cafe
- Enter a valid phone number, e.g. 0300 1234567.
- Back to site
- Sign in to Mooko
- Enter your work email. We'll send a one-time code, no password needed.
- Work email
- Continue with email
- New to Mooko?
- Register your restaurant
- One tap.
- Everything
- connected.
- Menu, codes and feedback in one place
- Analytics over 7, 30 or 90 days
- Your team, each with the right access
- Made for cafés and restaurants in Pakistan.

**aria-labels**: `a: Mooko home`, `section: Notifications alt+T`

**Alt texts**: "Mooko"

**Placeholders**: name: Cafe Baklava; city: Lahore; phone: 0300 1234567

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Mooko home | link | main | always | → `/` | 84×24 | 84×24 |
| name | input (text) | main | always |  | 350×48 | 384×48 |
| slug | input (text) | main | always |  | 350×48 | 384×48 |
| Choose one Café Coffee shop Restaurant Bakery Fast food Dessert shop O | select | main | always |  | 350×48 | 384×48 |
| city | input (text) | main | always |  | 350×48 | 182×48 |
| phone | input (tel) | main | always |  | 350×48 | 182×48 |
| address | input (text) | main | always |  | 350×48 | 384×48 |
| Create my restaurant | button | main | always | submits `registerRestaurant` | 350×48 | 384×48 |

Role required: none (anonymous). Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

Form `src/features/onboarding/components/restaurant-form.tsx`, schema `restaurantSignupSchema` (`src/features/onboarding/schemas.ts:16-38`), server-only validation.

| Field | Type | Required | Default | Rule and message | Normaliser / autofill |
|---|---|---|---|---|---|
| `name` "Restaurant name", placeholder "Cafe Baklava" | text | yes | "" | trimmed 2-80: "Enter your restaurant's name." / "Name is too long." | autocomplete organization |
| `slug` "Web address", hint `mooko.app/b/<slug>` (or `your-restaurant`) | text, mono | yes | follows the name via `slugify` until edited (`restaurant-form.tsx:86-124`) | lower-cased, 3-48, `^[a-z0-9]+(-[a-z0-9]+)*$`, not reserved (admin, api, app, auth, b, dashboard, login, logout, register, super-admin, terminal, wallet, www, mooko, support, help, static, assets, new, edit): "Use 3–48 lowercase letters, numbers and single hyphens (some words are reserved)."; taken (DB unique, 23505): "That web address is taken. Try another." | `src/features/restaurants/slug.ts:2-41` |
| `categoryId` "Type of business (optional)" | select, first option "Choose one" | no | "" | uuid or empty; an inactive or unknown category fails in the RPC (`category_not_found`) | options from `business_categories` |
| `city` "City", placeholder "Lahore" | text | yes | "" | trimmed 2-80: "Enter your city." / "City is too long." | address-level2 |
| `phone` "Phone (optional)", placeholder "0300 1234567" | tel | no | "" | `normalizePhone` to E.164 or "Enter a valid phone number, e.g. 0300 1234567." | `src/lib/phone.ts`; tel |
| `address` "Address (optional)" | text | no | "" | ≤300: "Address is too long." | street-address |

Other messages: "Check the highlighted fields.", "Too many attempts. Please try again later." (10 per hour per user), "You've registered the maximum number of restaurants. Contact Mooko to add more." (`limit_reached`: 3 restaurants per creator), "You already have a restaurant waiting for approval. We'll be in touch soon." (`pending_exists`), other DB errors via `friendlyDbError`. Values are echoed back after an error.

**Leaving halfway:** nothing is saved until the form is submitted. Coming back later (sign in with `next=/onboarding`, or open the URL) shows an empty form again. An account that already owns a restaurant still sees the form (browser state owner-with-restaurant) and can create up to three. If a restaurant of theirs has status `pending`, the page shows "<name> is waiting for approval" with "Go to your dashboard" instead (`page.tsx:35-50`).

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /onboarding | Set up your restaurant | [default-320.webp](../screenshots/public/onboarding/default-320.webp), [default-390.webp](../screenshots/public/onboarding/default-390.webp), [default-768.webp](../screenshots/public/onboarding/default-768.webp), [default-1440.webp](../screenshots/public/onboarding/default-1440.webp) |
| errors | 390, 1440 | 200 /onboarding (/onboarding) | Set up your restaurant | [errors-390.webp](../screenshots/public/onboarding/errors-390.webp), [errors-1440.webp](../screenshots/public/onboarding/errors-1440.webp) |
| typed | 390, 1440 | 200 /onboarding | Set up your restaurant | [typed-390.webp](../screenshots/public/onboarding/typed-390.webp), [typed-1440.webp](../screenshots/public/onboarding/typed-1440.webp) |
| typed-errors | 390, 1440 | 200 /onboarding (/onboarding) | Set up your restaurant | [typed-errors-390.webp](../screenshots/public/onboarding/typed-errors-390.webp), [typed-errors-1440.webp](../screenshots/public/onboarding/typed-errors-1440.webp) |
| signed-out | 390, 1440 | 200 /login?next=%2Fonboarding | Sign in to Mooko | [signed-out-390.webp](../screenshots/public/onboarding/signed-out-390.webp), [signed-out-1440.webp](../screenshots/public/onboarding/signed-out-1440.webp) |
| owner-with-restaurant | 390, 1440 | 200 /onboarding | Set up your restaurant | [owner-with-restaurant-390.webp](../screenshots/public/onboarding/owner-with-restaurant-390.webp), [owner-with-restaurant-1440.webp](../screenshots/public/onboarding/owner-with-restaurant-1440.webp) |

| State | What shows | Source |
|---|---|---|
| loading | Root `src/app/loading.tsx`: `/logo/loader.svg` 80px centred, sr-only "Loading" (route transitions only) | code |
| empty / one item / full | not applicable: no list data | code |
| error | Root `src/app/error.tsx` → `RouteError`; root layout failure → `global-error.tsx` "Something went wrong" / "Mooko couldn't load. Check your connection and try again." with "Try again" and "Homepage" (not rendered: no way to make it fail without changing code) | code |
| offline | Not stored by the service worker; navigation offline shows `/offline` (see offline.md, served-by-worker state) | code `public/sw.js:167-168`, browser |
| no permission / trial ended / suspended | not applicable: public page, no account state | code |
| waiting for approval | "<name> is waiting for approval" / "You can already set up your menu and profile in the dashboard. Your page goes live once Mooko approves it." / "Go to your dashboard" — not rendered: `register_restaurant` now creates restaurants as `active`, so only an older pending row could show it | code `page.tsx:35-50`, local DB function |
| success | redirect to `/dashboard?welcome=1` (not submitted: it would add a restaurant to the local seed account) | code |

## 9. Data in

`restaurants` (id, name) where `created_by` = user and `status = 'pending'`, limit 1; `business_categories` (id, name) where `is_active`, ordered by `sort_order` (`page.tsx:30-33`). Per request (no cache): `private, no-store`.

## 10. Data out and side effects

`registerRestaurant` → RPC `public.register_restaurant` (security definer; latest definition `supabase/migrations/20261216170000_v2_notifications.sql:476`), which: refuses callers without a profile; refuses a 4th restaurant (`limit_reached`); copies the category's default settings; inserts `restaurants` (status `active`, `is_published` true), a default branch "Main branch", `restaurant_settings`, an owner `restaurant_members` row, a 30-day `restaurant_subscriptions` trial on the trial plan (`trial_plan_missing` if none), writes audit `restaurant.register`, and publishes `owner.signed_up` (`app.publish_event`, same transaction; with V2 off the event waits undelivered) for the welcome email. Then the `mooko_restaurant` cookie (1 year) and redirect.

## 11. Roles

Any signed-in account. The RPC re-checks `auth.uid()` and the profile; RLS is bypassed only inside the definer function.

## 12. Accessibility

Heading order (390): h1 "Set up your restaurant".

Landmarks: main.

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | Mooko home | outline 1px #111111 @0.5 |
| 2 | input | name | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 3 | input | slug | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 4 | select | Choose one Café Coffee shop Restaurant Bakery Fast | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 5 | input | city | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 6 | input | phone | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 7 | input | address | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 8 | button | Create my restaurant | shadow #111111 @0.5 0px 0px 0px 3px, |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | Step 2 of 2 · The basics for your Mooko page. Your | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 13px / 400 | mooko.app/b/your-restaurant | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 32px / 800 | Set up your restaurant | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 15px / 500 | Restaurant name | 6 |
| 18.88 | yes | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 16px / 600 | Create my restaurant | 1 |

Controls under 44px in either dimension at 390: "Mooko home" 84×24 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 280 ms on p "Step 2 of 2 · The basics for your Mooko page. Your 30-day fr"; 1440px 256 ms on p "Step 2 of 2 · The basics for your Mooko page. Your 30-day fr".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 159uqo7mb-fgu.js 43, 0sr43olfo6l6t.js 35, 3s8rtw_40qwpw.js 31, 3gd202kmygwbk.js 27, 3l7xyu20gtf0k.js 13.

## 14. Tests

`tests/e2e/self-signup.spec.ts` ("a new owner registers a restaurant that goes live on a 30-day trial"), `tests/e2e/journeys.spec.ts`, `supabase/tests/self_signup_smoke.sql`, `plan_limits_smoke.sql`, `subscriptions_smoke.sql`. Not covered: the 3-restaurant limit message in the UI, slug collision message.

## 15. Known issues and open questions

- Owners who already have a restaurant can open `/onboarding` and create more (up to 3); the page does not say so or link back (browser state owner-with-restaurant).
- The waiting-for-approval branch and the `pending_exists` message are dead paths: restaurants are created `active` (D1 2026-12-03, local `register_restaurant`).
- Signed-out requests get HTTP 200 and a client-side redirect to sign-in (streamed `NEXT_REDIRECT`, meta refresh after 1 s) instead of a 307: `/onboarding` is not in the proxy's protected prefixes (`src/lib/navigation.ts:23`), so the page's own `requireUser` redirect happens after streaming has started (HTTP, Step 12).
- Uses a different `AuthShell` (`components/auth/auth-shell.tsx`) from login and register (`components/auth-shell.tsx`): no lime aside at 1440 (browser: single column at every width), no step bar; "Step 2 of 2" is plain text in the description.
