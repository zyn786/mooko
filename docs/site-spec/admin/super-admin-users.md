# Super Admin: Admins

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/super-admin/users` | admin | complete | 2026-12-29 | all V2 flags on (port 3100); no flag | local test Super Admin `admin.check@example.test` (authenticator enrolled on the local database for this step; every admin capture uses an AAL2 session); local test owner of Caffé Praha (non-admin check); signed out |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/super-admin/users/page.tsx`; `GrantAdminForm`, `RevokeAdminButton` in `src/features/super-admin/components/admin-users.tsx`; actions `grantAdmin`, `revokeAdmin` | code |
| Who can open it | signed out → the proxy redirects to `/login?next=…`; signed in without the `super_admin` role → 404 (`getAdminGate`, `src/features/super-admin/guard.ts:15-19`); admin whose session is not AAL2 → the two-factor screen replaces the page at the same address (`src/app/super-admin/layout.tsx:164-173`) | code |
| Title | "Admins · Mooko Admin" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

Who can open the admin area, whether each has an authenticator, and adding or removing admins. Primary action: "Make platform admin".

|  |  |
|---|---|
| Arrives from | sidebar "Security" |
| Exits | the Audit log and Event deliveries tabs |

Every link on the page (390 and 1440 combined):

| Text | Goes to | Region | Opens |
|---|---|---|---|
| ADMIN | /super-admin | other |  |
| Overview | /super-admin | other |  |
| Restaurants | /super-admin/restaurants | other |  |
| Billing | /super-admin/payments | other |  |
| Platform settings | /super-admin/brand-page | other |  |
| Security | /super-admin/users | other |  |
| Restaurant dashboard | /dashboard | other |  |
| Admins | /super-admin/users | main |  |
| Audit log | /super-admin/audit-logs | main |  |
| Event deliveries | /super-admin/events | main |  |
| Find a restaurant | /super-admin/restaurants | header |  |

## 3. Layout

1. h1 "Security", "Admins can see and change every restaurant, so each one must sign in with an authenticator app."; tabs Admins / Audit log / Event deliveries.
2. Status line: "N admin(s) · everyone has an authenticator set up." (white, shield) or "… · N without an authenticator yet. They can't open the admin area until they set one up." (amber).
3. Two columns from 1024px: the admin list (initials, name or email, "You" pill, email, "Authenticator on" lime or "No authenticator yet" amber, "Signed in N min ago" / "Last sign-in …" / "Never signed in", "Admin since …", and a red "Remove" for others when there is more than one admin) and a sticky "Add an admin" card ("Creates an invite-only account if the email is new. They need an authenticator before they can open the admin area. Only add people you trust fully.") with Email and "Make platform admin".

The admin shell (black top bar and drawer on phones, icon rail at 768-1023px, black sidebar with search from 1024px) and the access gate are described in `admin/super-admin.md`; this file covers the page inside it.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 922px | none | sticky header 320×56px top 0px z30 | [default-320.webp](../screenshots/admin/users/default-320.webp) |
| 390px | 846px | none | sticky header 390×56px top 0px z30 | [default-390.webp](../screenshots/admin/users/default-390.webp) |
| 768px | 1024px | none | sticky aside 72×1024px top 0px zauto | [default-768.webp](../screenshots/admin/users/default-768.webp) |
| 1440px | 900px | none | sticky aside 256×900px top 0px zauto; sticky div 352×250px top 276px zauto | [default-1440.webp](../screenshots/admin/users/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/56 | aside @0/900 |
| main @56/790 | nav "Super Admin" @116/228 |
| nav "Security" @207/44 | main @0/566 |
|  | nav "Security" @130/44 |

Text visible at 320 but not 1440: none.

Text visible at 1440 but not 320: "Overview", "Restaurants", "Billing", "Platform settings", "Restaurant dashboard", "Sign out".

Header controls by width:

| Width | Items in order (w×h px) |
|---|---|
| 320px | ADMIN → /super-admin (157×24); Find a restaurant → /super-admin/restaurants (44×44); Open menu (44×44) |
| 390px | ADMIN → /super-admin (157×24); Find a restaurant → /super-admin/restaurants (44×44); Open menu (44×44) |
| 768px | none |
| 1440px | none |

## 4. Style

| Element | Sample | Font size/line-height weight | Colour | Background | Border | Radius | Padding | Shadow | Size at 390 |
|---|---|---|---|---|---|---|---|---|---|
| body | ADMIN Security Admins can see and change | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×846 |
| main | Security Admins can see and change every | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 16px | none | 390×790 |
| h1 | Security | Plus Jakarta Sans 32px/35.2px 800 ls -0.96px (1440: 30px/37.5px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×35 |
| h2 | Add an admin | Plus Jakarta Sans 17px/23.375px 600 ls -0.425px (1440: 16px/22px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 316×23 |
| bodyText | Admins can see and change every restaura | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×72 |
| mutedText | Admins can see and change every restaura | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×72 |
| primaryButton | Make platform admin | Inter 16px/24px 600 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 12px | 8px 16px | none | 316×44 |
| input |  | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #D4D4CE (--input) | 12px | 4px 12px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 316×44 |
| label | Email | Inter 15px/15px 500 (1440: 14px/14px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 316×15 |
| card | Add an admin Creates an invite-only acco | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 16px | 20px 0px | none | 350×300 |
| headerBar | ADMIN | Inter 16px/24px 400 | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 0px | 0px | none | 390×56 |
| badge | AD | Plus Jakarta Sans 15px/22px 700 (1440: 14px/20px) | #C7F36B (brand lime) | #111111 (brand black / --foreground) | none | 3.35544e+07px | 0px | none | 44×44 |

Icons (lucide, rendered size, count at 390): search 20px ×1, menu 20px ×1, shield-check 20px ×1, shield-check 12px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /_next/image?url=%2Ficons%2Ficon-192.png&w=96&q=75 |  | 0x0 | "" (decorative) | lazy |
| img | /logo/logo-white-static.svg | 512x146 | 0x0 | "Mooko" | lazy |
| img | /logo/logo-white-static.svg | 512x146 | 84x24 | "Mooko" | lazy |

Motion at 390 (computed after load): `div.rise.mb-6.flex` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (3); color, box-shadow 0.15s cubic-bezier(0.4, 0, 0.2, 1) (1). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- ADMIN

**main**

- Security
- Admins can see and change every restaurant, so each one must sign in with an authenticator app.
- Admins
- Audit log
- Event deliveries
- 1 admin · everyone has an authenticator set up.
- AD
- admin.check@example.test
- You
- Authenticator on
- Signed in 14 min ago
- Admin since 17 Dec 2026
- Add an admin
- Creates an invite-only account if the email is new. They need an authenticator before they can open the admin area. Only add people you trust fully.
- Email
- Make platform admin

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- admins
- · 1 without an authenticator yet. They can't open the admin area until they set one up.
- SP
- spec.new@example.test
- No authenticator yet
- Last sign-in 18 Dec, 04:09
- 29 Dec 2026
- Remove
- Signed in 15 min ago
- Enter a valid email address.
- Enter a valid email.

**aria-labels**: `a: Super Admin overview`, `a: Find a restaurant`, `nav: Super Admin`, `a: Overview`, `a: Restaurants`, `a: Billing`, `a: Platform settings`, `a: Security`, `a: Restaurant dashboard`, `input: Quick search: restaurants`, `nav: Super Admin`, `a: Find a restaurant`, `button: Open menu`, `nav: Security`, `section: Notifications alt+T`

**Alt texts**: "", "Mooko", "Mooko"

**Placeholders**: q: Find a restaurant

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| ADMIN | link | header | always | navigates to `/super-admin` | 157×24 | 224×24 |
| Find a restaurant | link | header | always | navigates to `/super-admin/restaurants` | 44×44 | hidden |
| Open menu | button | header | always |  | 44×44 | hidden |
| Admins | link | main | always | navigates to `/super-admin/users` | 79×44 | 83×44 |
| Audit log | link | main | always | navigates to `/super-admin/audit-logs` | 89×44 | 93×44 |
| Event deliveries | link | main | always | navigates to `/super-admin/events` | 139×44 | 140×44 |
| email | input (email) | main | always |  | 316×44 | 120×44 |
| Make platform admin | button | main | always | `grantAdmin`: account created if new, RPC `admin_set_platform_admin` (grant); toast "<email> is now a platform admin. They must set up an authenticator app on first visit." | 316×44 | 174×44 |
| Quick search: restaurants | input (search) | other | 1440 only |  | hidden | 224×44 |
| Overview | link | other | 1440 only | navigates to `/super-admin` | hidden | 232×44 |
| Restaurants | link | other | 1440 only | navigates to `/super-admin/restaurants` | hidden | 232×44 |
| Billing | link | other | 1440 only | navigates to `/super-admin/payments` | hidden | 232×44 |
| Platform settings | link | other | 1440 only | navigates to `/super-admin/brand-page` | hidden | 232×44 |
| Security | link | other | 1440 only | navigates to `/super-admin/users` | hidden | 232×44 |
| Restaurant dashboard | link | other | 1440 only | navigates to `/dashboard` | hidden | 232×44 |
| Sign out | button | other | 1440 only |  | hidden | 232×44 |

Role required: Super Admin (AAL2). Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

**Add an admin**: Email (`type=email`, valid email) → "Enter a valid email address." under the field and the toast "Enter a valid email." (browser, state email-error).

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /super-admin/users | Security | [default-320.webp](../screenshots/admin/users/default-320.webp), [default-390.webp](../screenshots/admin/users/default-390.webp), [default-768.webp](../screenshots/admin/users/default-768.webp), [default-1440.webp](../screenshots/admin/users/default-1440.webp) |
| admin-without-authenticator | 320, 390, 768, 1440 | 200 /super-admin/users | Security | [admin-without-authenticator-320.webp](../screenshots/admin/users/admin-without-authenticator-320.webp), [admin-without-authenticator-390.webp](../screenshots/admin/users/admin-without-authenticator-390.webp), [admin-without-authenticator-768.webp](../screenshots/admin/users/admin-without-authenticator-768.webp), [admin-without-authenticator-1440.webp](../screenshots/admin/users/admin-without-authenticator-1440.webp) |
| email-error | 390, 1440 | 200 /super-admin/users (pressed Make platform admin with no email (refused by the server before any write)) | Security | [email-error-390.webp](../screenshots/admin/users/email-error-390.webp), [email-error-1440.webp](../screenshots/admin/users/email-error-1440.webp) |

| State | What shows | Source |
|---|---|---|
| one admin | "1 admin · everyone has an authenticator set up.", no Remove (default) | browser |
| admin without authenticator | amber status line, second row with "No authenticator yet", "Never signed in" … and Remove (state admin-without-authenticator, local role row) | browser |
| refused | "Enter a valid email address." + toast "Enter a valid email." (state email-error) | browser |

## 9. Data in

`listPlatformAdmins()` (user_roles super_admin rows with profile, last sign-in and whether a verified TOTP factor exists).

## 10. Data out and side effects

`grantAdmin` / `revokeAdmin` → RPC `admin_set_platform_admin` (AAL2 re-checked; audited). Your own row never has "Remove".

## 11. Roles

Super Admin only.

## 12. Accessibility

Heading order (390): h1 "Security" → h2 "Add an admin".

Landmarks: header, main, nav "Security".

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | ADMIN | outline 1px #111111 @0.5 |
| 2 | a | Find a restaurant | outline 1px #111111 @0.5 |
| 3 | button | Open menu | outline 1px #111111 @0.5 |
| 4 | a | Admins | outline 1px #111111 @0.5 |
| 5 | a | Audit log | outline 1px #111111 @0.5 |
| 6 | a | Event deliveries | outline 1px #111111 @0.5 |
| 7 | input | email | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 8 | button | Make platform admin | shadow #111111 @0.5 0px 0px 0px 3px, |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | Admins can see and change every restaurant, so eac | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 600 | Audit log | 2 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 400 | Signed in 14 min ago | 2 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | Creates an invite-only account if the email is new | 1 |
| 14.8 | yes | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 13px / 700 | ADMIN | 1 |
| 14.8 | yes | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 13px / 600 | Authenticator on | 1 |
| 16.54 | yes | #111111 (brand black / --foreground) | #F0F0ED (soft / --muted) | 13px / 600 | You | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 32px / 800 | Security | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 15px / 600 | Admins | 1 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 15px / 400 | 1 admin · everyone has an authenticator set up. | 1 |

Controls under 44px in either dimension at 390: "ADMIN" 157×24 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

Only the local database was changed for states (rows with ids starting `5bec0000-` and "Spec test" text, or recorded values changed and put back after each capture). Nothing was saved through the page: error states send input the server refuses before any write, menus and selects were opened and closed. Local two-factor was switched on in `supabase/config.jsonc` for this step only and switched off again afterwards.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 148 ms on div "Creates an invite-only account if the email is new. They nee"; 1440px 168 ms on div "Creates an invite-only account if the email is new. They nee".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 1qhkq9j_jo1ux.js 70, 0sr43olfo6l6t.js 35, 030f994j92nzr.js 31, 2nmk3uxedle-9.js 25, 3l7xyu20gtf0k.js 13.

## 14. Tests

`tests/e2e/super-admin.spec.ts` ("grant and revoke a platform admin; can't revoke yourself").

## 15. Known issues and open questions

- Remove uses the browser's `window.confirm`, not the app's alert dialog (code `admin-users.tsx:55`).
- Granting admin rights, the most powerful change in the product, needs no confirmation and no recent sign-in (code `admin-users.tsx`, `actions.ts:grantAdmin`).
