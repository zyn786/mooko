# Super Admin: Inbox

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/super-admin/inbox` | admin | complete | 2026-12-29 | all V2 flags on (port 3100); no flag | local test Super Admin `admin.check@example.test` (authenticator enrolled on the local database for this step; every admin capture uses an AAL2 session); local test owner of Caffé Praha (non-admin check); signed out |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/super-admin/inbox/page.tsx`; button `src/features/super-admin/components/contact-actions.tsx`; action `setContactStatus` in `src/features/super-admin/actions.ts` | code |
| Who can open it | signed out → the proxy redirects to `/login?next=…`; signed in without the `super_admin` role → 404 (`getAdminGate`, `src/features/super-admin/guard.ts:15-19`); admin whose session is not AAL2 → the two-factor screen replaces the page at the same address (`src/app/super-admin/layout.tsx:164-173`) | code |
| Query string | `status` = new (default), handled, all; `page` from 1 | code |
| Title | "Inbox · Mooko Admin" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

Messages sent through the website contact form, to answer and tick off. Primary action: "Reply by email", then "Mark handled".

|  |  |
|---|---|
| Arrives from | the Overview's Inbox tab (with a lime count of new messages), the sidebar count on Overview |
| Exits | `mailto:` reply with a prepared subject, `https://wa.me/…` (new tab), `tel:`, the Overview tab |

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
| Inbox | /super-admin/inbox | main |  |
| New 0 | /super-admin/inbox | main |  |
| Handled 0 | /super-admin/inbox?status=handled | main |  |
| All 0 | /super-admin/inbox?status=all | main |  |
| Find a restaurant | /super-admin/restaurants | header |  |

## 3. Layout

1. h1 "Overview" with the tab row (Inbox active). Description: "N new messages from the website contact form." or "Messages from the website contact form. You're all caught up."
2. Filter pills New / Handled / All, each with a count (New's count lime when above 0).
3. One white card per message, newest first: lime left edge when new; initials circle (black/lime when new); name, time (Pakistan), email; chips for restaurant name and city when given; the message as a quote (line breaks kept); a footer: "Reply by email", "WhatsApp" and the phone number when a phone was given, and on the right "Mark handled" (black) or "Move to new" (ghost).
4. Empty: "Inbox zero" (New) or "Nothing here", "Messages sent from the contact page appear here."
5. Pagination ("Previous", "Page N of M", "Next") when there is more than one page.

The admin shell (black top bar and drawer on phones, icon rail at 768-1023px, black sidebar with search from 1024px) and the access gate are described in `admin/super-admin.md`; this file covers the page inside it.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 844px | none | sticky header 320×56px top 0px z30 | [default-320.webp](../screenshots/admin/inbox/default-320.webp) |
| 390px | 844px | none | sticky header 390×56px top 0px z30 | [default-390.webp](../screenshots/admin/inbox/default-390.webp) |
| 768px | 1024px | none | sticky aside 72×1024px top 0px zauto | [default-768.webp](../screenshots/admin/inbox/default-768.webp) |
| 1440px | 900px | none | sticky aside 256×900px top 0px zauto | [default-1440.webp](../screenshots/admin/inbox/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/56 | aside @0/900 |
| main @56/517 | nav "Super Admin" @116/228 |
| nav "Overview" @183/44 | main @0/520 |
| nav "Filter by status" @251/44 | nav "Overview" @130/44 |
|  | nav "Filter by status" @198/44 |

Text visible at 320 but not 1440: none.

Text visible at 1440 but not 320: "Restaurants", "Billing", "Platform settings", "Security", "Restaurant dashboard", "Sign out".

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
| body | ADMIN Overview Messages from the website | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×844 |
| main | Overview Messages from the website conta | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 16px | none | 390×517 |
| h1 | Overview | Plus Jakarta Sans 32px/35.2px 800 ls -0.96px (1440: 30px/37.5px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×35 |
| bodyText | Messages from the website contact form. | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×48 |
| mutedText | Messages from the website contact form. | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×48 |
| primaryButton | New 0 | Inter 15px/22px 600 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 3.35544e+07px | 0px 8px 0px 16px | none | 89×44 |
| outlineButton | Handled 0 | Inter 15px/22px 600 (1440: 14px/20px) | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 3.35544e+07px | 0px 8px 0px 16px | none | 119×44 |
| card | Inbox zero Messages sent from the contac | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px dashed #E7E7E3 (--border) | 16px | 48px 24px | none | 350×238 |
| headerBar | ADMIN | Inter 16px/24px 400 | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 0px | 0px | none | 390×56 |
| badge | 0 | Inter 13px/18px 600 (1440: 12px/16px) | #FFFFFF (white / --card) | #FFFFFF @0.15 (hard-coded) | none | 3.35544e+07px | 2px 6px | none | 24×22 |

Icons (lucide, rendered size, count at 390): search 20px ×1, menu 20px ×1, inbox 20px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /_next/image?url=%2Ficons%2Ficon-192.png&w=96&q=75 |  | 0x0 | "" (decorative) | lazy |
| img | /logo/logo-white-static.svg | 512x146 | 0x0 | "Mooko" | lazy |
| img | /logo/logo-white-static.svg | 512x146 | 84x24 | "Mooko" | lazy |

Motion at 390 (computed after load): `div.rise.mb-6.flex` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (5). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- ADMIN

**main**

- Overview
- Messages from the website contact form. You're all caught up.
- Overview
- Inbox
- New
- 0
- Handled
- 0
- All
- 0
- Inbox zero
- Messages sent from the contact page appear here.

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- 1 new message from the website contact form.
- SG
- Spec Test Guest
- (new)
- 28 Dec, 23:15
- spec.contact@example.test
- Spec Test Kitchen
- Lahore
- Hello, we run a small cafe and want QR menus on our tables. Can you call us this week? (spec test, l
- Reply by email
- WhatsApp
- (opens WhatsApp)
- <phone>
- Mark handled
- message
- SH
- Spec Handled
- 27 Dec, 02:16
- spec.handled@example.test
- Do you support more than one branch? (spec test, local)
- Move to new
- 28 Dec, 23:16
- Nothing here

**aria-labels**: `a: Super Admin overview`, `a: Find a restaurant`, `nav: Super Admin`, `a: Overview`, `a: Restaurants`, `a: Billing`, `a: Platform settings`, `a: Security`, `a: Restaurant dashboard`, `input: Quick search: restaurants`, `nav: Super Admin`, `a: Find a restaurant`, `button: Open menu`, `nav: Overview`, `nav: Filter by status`, `section: Notifications alt+T`

**Alt texts**: "", "Mooko", "Mooko"

**Placeholders**: q: Find a restaurant

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| ADMIN | link | header | always | navigates to `/super-admin` | 157×24 | 224×24 |
| Find a restaurant | link | header | always | navigates to `/super-admin/restaurants` | 44×44 | hidden |
| Open menu | button | header | always |  | 44×44 | hidden |
| Overview | link | main | always | navigates to `/super-admin` | 93×44 | 232×44 |
| Inbox | link | main | always | navigates to `/super-admin/inbox` | 64×44 | 69×44 |
| New 0 | link | main | always | filter → `?status=…` (counts per status) | 89×44 | 86×44 |
| Handled 0 | link | main | always | filter → `?status=…` (counts per status) | 119×44 | 114×44 |
| All 0 | link | main | always | filter → `?status=…` (counts per status) | 77×44 | 76×44 |
| Quick search: restaurants | input (search) | other | 1440 only |  | hidden | 224×44 |
| Restaurants | link | other | 1440 only | navigates to `/super-admin/restaurants` | hidden | 232×44 |
| Billing | link | other | 1440 only | navigates to `/super-admin/payments` | hidden | 232×44 |
| Platform settings | link | other | 1440 only | navigates to `/super-admin/brand-page` | hidden | 232×44 |
| Security | link | other | 1440 only | navigates to `/super-admin/users` | hidden | 232×44 |
| Restaurant dashboard | link | other | 1440 only | navigates to `/dashboard` | hidden | 232×44 |
| Sign out | button | other | 1440 only |  | hidden | 232×44 |

Role required: Super Admin (AAL2). Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

not applicable (no form on this page)

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /super-admin/inbox | Overview | [default-320.webp](../screenshots/admin/inbox/default-320.webp), [default-390.webp](../screenshots/admin/inbox/default-390.webp), [default-768.webp](../screenshots/admin/inbox/default-768.webp), [default-1440.webp](../screenshots/admin/inbox/default-1440.webp) |
| messages | 320, 390, 768, 1440 | 200 /super-admin/inbox | Overview | [messages-320.webp](../screenshots/admin/inbox/messages-320.webp), [messages-390.webp](../screenshots/admin/inbox/messages-390.webp), [messages-768.webp](../screenshots/admin/inbox/messages-768.webp), [messages-1440.webp](../screenshots/admin/inbox/messages-1440.webp) |
| handled | 390, 1440 | 200 /super-admin/inbox?status=handled | Overview | [handled-390.webp](../screenshots/admin/inbox/handled-390.webp), [handled-1440.webp](../screenshots/admin/inbox/handled-1440.webp) |
| all | 390, 1440 | 200 /super-admin/inbox?status=all | Overview | [all-390.webp](../screenshots/admin/inbox/all-390.webp), [all-1440.webp](../screenshots/admin/inbox/all-1440.webp) |
| handled-empty | 390, 1440 | 200 /super-admin/inbox?status=handled | Overview | [handled-empty-390.webp](../screenshots/admin/inbox/handled-empty-390.webp), [handled-empty-1440.webp](../screenshots/admin/inbox/handled-empty-1440.webp) |

| State | What shows | Source |
|---|---|---|
| no messages | "Inbox zero" (default) | browser |
| new and handled messages | one new card on New (state messages, local rows) | browser |
| handled filter | the handled card with "Move to new" (state handled) | browser |
| all | both cards (state all) | browser |
| handled, none | "Nothing here" (state handled-empty) | browser |
| message without phone | no WhatsApp or phone buttons | browser (state handled) |

## 9. Data in

`listContactRequests({ status, page })` and `countContactRequests()` (`contact_requests`: name, email, phone, restaurant name, city, message, status, created_at; RLS: Super Admins only).

## 10. Data out and side effects

`setContactStatus` → `contact_requests.status` (re-checks AAL2 admin; RLS).

## 11. Roles

Super Admin only. These are messages from prospective owners through the public contact form, not guest feedback (guest feedback messages are never shown to admins).

## 12. Accessibility

Heading order (390): h1 "Overview".

Landmarks: header, main, nav "Overview", nav "Filter by status".

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | ADMIN | outline 1px #111111 @0.5 |
| 2 | a | Find a restaurant | outline 1px #111111 @0.5 |
| 3 | button | Open menu | outline 1px #111111 @0.5 |
| 4 | a | Overview | outline 1px #111111 @0.5 |
| 5 | a | Inbox | outline 1px #111111 @0.5 |
| 6 | a | New 0 | outline 1px #111111 @0.5 |
| 7 | a | Handled 0 | outline 1px #111111 @0.5 |
| 8 | a | All 0 | outline 1px #111111 @0.5 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | Messages from the website contact form. You're all | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 600 | Overview | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 600 | Handled 0 | 2 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | Messages sent from the contact page appear here. | 1 |
| 14.8 | yes | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 13px / 700 | ADMIN | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 32px / 800 | Overview | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 15px / 600 | Inbox | 1 |
| 18.88 | yes | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 15px / 600 | New 0 | 1 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 16px / 600 | Inbox zero | 1 |

Controls under 44px in either dimension at 390: "ADMIN" 157×24 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

Only the local database was changed for states (rows with ids starting `5bec0000-` and "Spec test" text, or recorded values changed and put back after each capture). Nothing was saved through the page: error states send input the server refuses before any write, menus and selects were opened and closed. Local two-factor was switched on in `supabase/config.jsonc` for this step only and switched off again afterwards.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 144 ms on p "Messages from the website contact form. You're all caught up"; 1440px 184 ms on p "Messages from the website contact form. You're all caught up".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 1qhkq9j_jo1ux.js 70, 0sr43olfo6l6t.js 35, 030f994j92nzr.js 31, 2nmk3uxedle-9.js 25, 3l7xyu20gtf0k.js 13.

## 14. Tests

`tests/e2e/super-admin.spec.ts` (every admin page without horizontal overflow; access control: two-factor first, owners get 404)

## 15. Known issues and open questions

- "Mark handled" has no undo toast; it moves the card out of the New list at once (the Handled filter has "Move to new") (code `contact-actions.tsx`).
