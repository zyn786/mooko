# Super Admin: Mooko page

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/super-admin/brand-page` | admin | complete | 2026-12-29 | all V2 flags on (port 3100); no flag | local test Super Admin `admin.check@example.test` (authenticator enrolled on the local database for this step; every admin capture uses an AAL2 session); local test owner of Caffé Praha (non-admin check); signed out |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/super-admin/brand-page/page.tsx`; editor `src/features/brand-page/components/brand-page-editor.tsx`; action `saveBrandPage`, schema `brandPageSchema` (`src/features/brand-page/`); preview `src/components/dashboard/live-preview.tsx` | code |
| Who can open it | signed out → the proxy redirects to `/login?next=…`; signed in without the `super_admin` role → 404 (`getAdminGate`, `src/features/super-admin/guard.ts:15-19`); admin whose session is not AAL2 → the two-factor screen replaces the page at the same address (`src/app/super-admin/layout.tsx:164-173`) | code |
| Title | "Mooko page · Mooko Admin" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

Edit Mooko's own link page at `/b/mooko` (bio link, cards, table tents). Primary action: "Save page" (live at once).

|  |  |
|---|---|
| Arrives from | sidebar "Platform settings" |
| Exits | "View page" → `/b/mooko` (new tab), "Copy link", the Categories tab |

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
| View page | /b/mooko | main | new tab |
| Mooko page | /super-admin/brand-page | main |  |
| Categories | /super-admin/categories | main |  |
| Preview | /b/mooko | main | new tab |
| Find a restaurant | /super-admin/restaurants | header |  |

## 3. Layout

1. h1 "Platform settings", "Mooko's own link page at mooko.app/b/mooko, for your bio, cards and table tents. Changes go live when you save.", "View page"; tabs Mooko page / Categories.
2. Editor column (up to 896px) beside a live phone preview with a QR and "Copy link" (preview only on wide screens):
   - **Top of the page** ("Shown under the Mooko logo."): Subtitle, Main button text ("The button opens sign-up."), Intro, "Small print under the button", switches "Show WhatsApp button", "Show email button".
   - **Made by** ("The founder profile near the bottom of the page. Hidden while the name is empty."): "Add a founder profile" opens Photo, Name, Role, About, "Profile link (optional)".
   - **Links** ("Up to 8. Use a Mooko page like /pricing, or a full https:// link."): one row per link (icon, label, target) with Edit, Move up/down, Remove; "Add link".
   - **Feature list** ("Up to 6. Leave the list empty to hide the section."): "Section heading" and rows with Edit, Move, Remove; "Add feature".
3. Sticky bar at the bottom: "Save page", "Undo changes".

The admin shell (black top bar and drawer on phones, icon rail at 768-1023px, black sidebar with search from 1024px) and the access gate are described in `admin/super-admin.md`; this file covers the page inside it.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 2307px | 202px | sticky header 320×56px top 0px z30; sticky div 288×69px bottom 0px z10 | [default-320.webp](../screenshots/admin/brand-page/default-320.webp) |
| 390px | 2259px | 132px | sticky header 390×56px top 0px z30; sticky div 358×69px bottom 0px z10 | [default-390.webp](../screenshots/admin/brand-page/default-390.webp) |
| 768px | 1970px | none | sticky aside 72×1024px top 0px zauto; sticky div 656×69px bottom 0px z10 | [default-768.webp](../screenshots/admin/brand-page/default-768.webp) |
| 1440px | 1917px | none | sticky aside 256×900px top 0px zauto; sticky div 796×69px bottom 0px z10; sticky aside "Live preview" 300×679px bottom 24px zauto | [default-1440.webp](../screenshots/admin/brand-page/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/56 | aside @0/900 |
| main @56/2203 | nav "Super Admin" @116/228 |
| nav "Platform settings" @267/44 | main @0/1917 |
|  | nav "Platform settings" @130/44 |
|  | aside "Live preview" @198/679 |
|  | section "Share your page" @778/98 |

Text visible at 320 but not 1440: none.

Text visible at 1440 but not 320: "Overview", "Restaurants", "Billing", "Security", "Restaurant dashboard", "Sign out", "Scan with your phone", "localhost:3100/b/mooko".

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
| body | ADMIN Platform settings Mooko's own link | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×2259 |
| main | Platform settings Mooko's own link page | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 16px | none | 390×2203 |
| h1 | Platform settings | Plus Jakarta Sans 32px/35.2px 800 ls -0.96px (1440: 30px/37.5px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×35 |
| h2 | Top of the page | Plus Jakarta Sans 17px/23.375px 600 ls -0.425px (1440: 16px/22px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 316×23 |
| bodyText | Mooko's own link page at mooko.app/b/moo | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×72 |
| mutedText | Mooko's own link page at mooko.app/b/moo | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×72 |
| primaryButton | Save page | Inter 16px/24px 600 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 12px | 8px 16px | none | 113×44 |
| outlineButton | View page | Inter 16px/24px 600 (1440: 14px/20px) | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 1px solid #E7E7E3 (--border) | 12px | 8px 12px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 131×44 |
| input |  | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | 1px solid #D4D4CE (--input) | 12px | 4px 12px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 316×44 |
| label | Subtitle | Inter 15px/15px 500 (1440: 14px/14px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 316×15 |
| card | Top of the page Shown under the Mooko lo | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 16px | 20px 0px | none | 350×645 |
| headerBar | ADMIN | Inter 16px/24px 400 | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 0px | 0px | none | 390×56 |

Icons (lucide, rendered size, count at 390): search 20px ×1, menu 20px ×1, external-link 16px ×1, plus 16px ×3, receipt-text 18px ×1, pencil 16px ×7, sparkles 18px ×1, log-in 18px ×1, utensils 18px ×1, wifi 18px ×1, message-square-heart 18px ×1, qr-code 18px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /_next/image?url=%2Ficons%2Ficon-192.png&w=96&q=75 |  | 0x0 | "" (decorative) | lazy |
| img | /logo/logo-white-static.svg | 512x146 | 0x0 | "Mooko" | lazy |
| img | /logo/logo-white-static.svg | 512x146 | 84x24 | "Mooko" | lazy |
| img | data:image/svg+xml… | 150x150 | 0x0 | "QR code for http://localhost:3100/b/mooko" |  |

Motion at 390 (computed after load): `div.rise.mb-6.flex` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (15); color, box-shadow 0.15s cubic-bezier(0.4, 0, 0.2, 1) (5); all 0.15s cubic-bezier(0.4, 0, 0.2, 1) (2); transform, translate, scale, rotate 0.15s cubic-bezier(0.4, 0, 0.2, 1) (2). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- ADMIN

**main**

- Platform settings
- Mooko's own link page at mooko.app/b/mooko, for your bio, cards and table tents. Changes go live when you save.
- View page
- Mooko page
- Categories
- Top of the page
- Shown under the Mooko logo.
- Subtitle
- Main button text
- The button opens sign-up.
- Intro
- Small print under the button
- Show WhatsApp button
- Show email button
- Made by
- The founder profile near the bottom of the page. Hidden while the name is empty.
- Add a founder profile
- Links
- Up to 8. Use a Mooko page like /pricing, or a full https:// link.
- Link 1
- Plans and pricing
- /pricing
- Edit
- Plans and pricing
- Link 2
- How it works
- /#how-it-works
- Edit
- How it works
- Link 3
- Owner sign in
- /login
- Edit
- Owner sign in
- Add link
- Feature list
- Up to 6. Leave the list empty to hide the section.
- Section heading
- Feature 1
- Digital menu
- Photos, prices and search. Update it in seconds.
- Edit
- Digital menu
- Feature 2
- Wi-Fi in one tap
- No more spelling out the password.
- Edit
- Wi-Fi in one tap
- Feature 3
- Private feedback
- Hear about problems before they become reviews.
- Edit
- Private feedback
- Feature 4
- QR and NFC
- Print-ready table cards. Codes never need reprinting.
- Edit
- QR and NFC
- Add feature
- Save page
- Undo changes

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- Done
- Label
- Small text
- Goes to
- Icon
- Receipt
- Photo
- Upload
- JPG, PNG or WebP. Large phone photos are shrunk for you.
- Name
- Role
- e.g. Founder, Mooko
- About
- Profile link (optional)
- LinkedIn, Instagram or a personal site. Full https:// link.
- Add the button text.
- Check the highlighted fields.

**aria-labels**: `a: Super Admin overview`, `a: Find a restaurant`, `nav: Super Admin`, `a: Overview`, `a: Restaurants`, `a: Billing`, `a: Platform settings`, `a: Security`, `a: Restaurant dashboard`, `input: Quick search: restaurants`, `nav: Super Admin`, `a: Find a restaurant`, `button: Open menu`, `nav: Platform settings`, `button: Show WhatsApp button`, `button: Show email button`, `button: Move Plans and pricing up`, `button: Move Plans and pricing down`, `button: Remove Plans and pricing`, `button: Move How it works up`, `button: Move How it works down`, `button: Remove How it works`, `button: Move Owner sign in up`, `button: Move Owner sign in down`, `button: Remove Owner sign in`, `button: Move Digital menu up`, `button: Move Digital menu down`, `button: Remove Digital menu`, `button: Move Wi-Fi in one tap up`, `button: Move Wi-Fi in one tap down`, `button: Remove Wi-Fi in one tap`, `button: Move Private feedback up`, `button: Move Private feedback down`, `button: Remove Private feedback`, `button: Move QR and NFC up`, `button: Move QR and NFC down`, `button: Remove QR and NFC`, `aside: Live preview`, `section: Share your page`, `button: Copy link`, `a: Preview`, `section: Notifications alt+T`

**Alt texts**: "", "Mooko", "Mooko", "QR code for http://localhost:3100/b/mooko"

**Placeholders**: q: Find a restaurant

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| ADMIN | link | header | always | navigates to `/super-admin` | 157×24 | 224×24 |
| Find a restaurant | link | header | always | navigates to `/super-admin/restaurants` | 44×44 | hidden |
| Open menu | button | header | always |  | 44×44 | hidden |
| View page | link | main | always | `/b/mooko` in a new tab | 131×44 | 121×44 |
| Mooko page | link | main | always | navigates to `/super-admin/brand-page` | 114×44 | 116×44 |
| Categories | link | main | always | navigates to `/super-admin/categories` | 103×44 | 106×44 |
| (no name) | input (text) | main | always |  | 316×44 | 361×44 |
| Your menu, Wi-Fi, hours and guest feedback behind one QR code or NFC t | textarea | main | always |  | 316×112 | 738×64 |
| Show WhatsApp button | switch | main | always |  | 51×31 | 32×18 |
| Show email button | switch | main | always |  | 51×31 | 32×18 |
| Add a founder profile | button | main | always | opens the founder fields | 213×44 | 193×44 |
| Edit Plans and pricing | button | main | always | opens that link or feature row | 78×44 | 74×44 |
| Edit How it works | button | main | always | opens that link or feature row | 78×44 | 74×44 |
| Edit Owner sign in | button | main | always | opens that link or feature row | 78×44 | 74×44 |
| Add link | button | main | always | adds an empty row | 113×44 | 105×44 |
| Edit Digital menu | button | main | always | opens that link or feature row | 78×44 | 74×44 |
| Edit Wi-Fi in one tap | button | main | always | opens that link or feature row | 78×44 | 74×44 |
| Edit Private feedback | button | main | always | opens that link or feature row | 78×44 | 74×44 |
| Edit QR and NFC | button | main | always | opens that link or feature row | 78×44 | 74×44 |
| Add feature | button | main | always | adds an empty row | 141×44 | 130×44 |
| Save page | button | main | always | `saveBrandPage`; toast "Page saved. It's live now." | 113×44 | 103×44 |
| Undo changes | button | main | always | puts back the last saved version in the form (nothing is sent) | 144×44 | 130×44 |
| Quick search: restaurants | input (search) | other | 1440 only |  | hidden | 224×44 |
| Overview | link | other | 1440 only | navigates to `/super-admin` | hidden | 232×44 |
| Restaurants | link | other | 1440 only | navigates to `/super-admin/restaurants` | hidden | 232×44 |
| Billing | link | other | 1440 only | navigates to `/super-admin/payments` | hidden | 232×44 |
| Platform settings | link | other | 1440 only | navigates to `/super-admin/brand-page` | hidden | 232×44 |
| Security | link | other | 1440 only | navigates to `/super-admin/users` | hidden | 232×44 |
| Restaurant dashboard | link | other | 1440 only | navigates to `/dashboard` | hidden | 232×44 |
| Sign out | button | other | 1440 only |  | hidden | 232×44 |
| Preview | link | main | 1440 only | navigates to `/b/mooko` | hidden | 32×32 |

Role required: Super Admin (AAL2). Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

**Mooko page** (one form, server action):

| Field | Rules | Error |
|---|---|---|
| Subtitle | ≤ 80 | "Keep it under 80 characters." |
| Main button text | 2-40 | "Add the button text." (browser, state button-text-error) |
| Intro | ≤ 300 | "Keep it under 300 characters." |
| Small print under the button | ≤ 80 | as above |
| Links (up to 8): Label / Small text / Goes to / Icon | label 2-40, hint ≤ 60, target a path like `/pricing` or `https://`, `mailto:`, `tel:` | "Add a label.", "Use a page like /pricing, or a full https:// link." |
| Feature list: Section heading; features (up to 6) Title / Description / Icon | heading ≤ 60; title 2-40; description ≤ 120 | "Add a title.", "Keep it under 120 characters." |
| Founder: Photo (uploader), Name, Role, About, Profile link | ≤ 60 / 60 / 400; link `https://` only; photo only from Mooko's uploader | "Use a full https:// link.", "Upload the photo with the uploader." |

Rows with errors open by themselves. Refused input also shows the toast "Check the highlighted fields."

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /super-admin/brand-page | Platform settings | [default-320.webp](../screenshots/admin/brand-page/default-320.webp), [default-390.webp](../screenshots/admin/brand-page/default-390.webp), [default-768.webp](../screenshots/admin/brand-page/default-768.webp), [default-1440.webp](../screenshots/admin/brand-page/default-1440.webp) |
| link-open | 390, 1440 | 200 /super-admin/brand-page | Platform settings | [link-open-390.webp](../screenshots/admin/brand-page/link-open-390.webp), [link-open-1440.webp](../screenshots/admin/brand-page/link-open-1440.webp) |
| founder-open | 390, 1440 | 200 /super-admin/brand-page | Platform settings | [founder-open-390.webp](../screenshots/admin/brand-page/founder-open-390.webp), [founder-open-1440.webp](../screenshots/admin/brand-page/founder-open-1440.webp) |
| button-text-error | 390, 1440 | 200 /super-admin/brand-page (cleared Main button text and pressed Save page (refused by the server before any write)) | Platform settings | [button-text-error-390.webp](../screenshots/admin/brand-page/button-text-error-390.webp), [button-text-error-1440.webp](../screenshots/admin/brand-page/button-text-error-1440.webp) |

| State | What shows | Source |
|---|---|---|
| default | the saved page (3 links, 4 features, no founder) | browser |
| link open | Label, Small text, Goes to, Icon for "Plans and pricing" (state link-open) | browser |
| founder open | the founder fields (state founder-open) | browser |
| refused | "Add the button text." (state button-text-error) | browser |

## 9. Data in

`getBrandPage()` (single `brand_page` row); the preview reloads when the saved version changes.

## 10. Data out and side effects

`saveBrandPage` → `brand_page` update (RLS: AAL2 Super Admin; audited by trigger); the `/b/mooko` cache tag is refreshed.

## 11. Roles

Super Admin only.

## 12. Accessibility

Heading order (390): h1 "Platform settings" → h2 "Top of the page" → h2 "Made by" → h2 "Links" → h2 "Feature list".

Landmarks: header, main, nav "Platform settings".

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | ADMIN | outline 1px #111111 @0.5 |
| 2 | a | Find a restaurant | outline 1px #111111 @0.5 |
| 3 | button | Open menu | outline 1px #111111 @0.5 |
| 4 | a | View page | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 5 | a | Mooko page | outline 1px #111111 @0.5 |
| 6 | a | Categories | outline 1px #111111 @0.5 |
| 7 | input |  | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 8 | input |  | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 9 | textarea |  | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 10 | input |  | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 11 | button | Show WhatsApp button | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 12 | button | Show email button | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 13 | button | Add a founder profile | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 14 | button | Edit Plans and pricing | shadow #111111 @0.5 0px 0px 0px 3px, |
| 15 | button | Edit How it works | shadow #111111 @0.5 0px 0px 0px 3px, |
| 16 | button | Edit Owner sign in | shadow #111111 @0.5 0px 0px 0px 3px, |
| 17 | button | Add link | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 18 | input |  | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 19 | button | Edit Digital menu | shadow #111111 @0.5 0px 0px 0px 3px, |
| 20 | button | Edit Wi-Fi in one tap | shadow #111111 @0.5 0px 0px 0px 3px, |
| 21 | button | Edit Private feedback | shadow #111111 @0.5 0px 0px 0px 3px, |
| 22 | button | Edit QR and NFC | shadow #111111 @0.5 0px 0px 0px 3px, |
| 23 | button | Add feature | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 24 | button | Save page | shadow #111111 @0.5 0px 0px 0px 3px, |
| 25 | button | Undo changes | shadow #111111 @0.5 0px 0px 0px 3px, |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | Mooko's own link page at mooko.app/b/mooko, for yo | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 600 | Categories | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | Shown under the Mooko logo. | 6 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 400 | The button opens sign-up. | 8 |
| 14.8 | yes | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 13px / 700 | ADMIN | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 32px / 800 | Platform settings | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 16px / 600 | View page | 5 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 15px / 600 | Mooko page | 1 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 17px / 600 | Top of the page | 4 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 15px / 500 | Subtitle | 5 |

Controls under 44px in either dimension at 390: "ADMIN" 157×24, "Show WhatsApp button" 51×31, "" 51×31, "Show email button" 51×31, "" 51×31 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

Only the local database was changed for states (rows with ids starting `5bec0000-` and "Spec test" text, or recorded values changed and put back after each capture). Nothing was saved through the page: error states send input the server refuses before any write, menus and selects were opened and closed. Local two-factor was switched on in `supabase/config.jsonc` for this step only and switched off again afterwards.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 168 ms on p "Mooko's own link page at mooko.app/b/mooko, for your bio, ca"; 1440px 172 ms on p "Mooko's own link page at mooko.app/b/mooko, for your bio, ca".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 1qhkq9j_jo1ux.js 70, 3v-yttnwwnp6l.js 37, 0sr43olfo6l6t.js 35, 030f994j92nzr.js 31, 2nmk3uxedle-9.js 25.

## 14. Tests

`tests/e2e/super-admin.spec.ts` ("Mooko page: admin edits go live at /b/mooko at once; bad links are refused", opt-in with `E2E_BRAND_PAGE=1`).

## 15. Known issues and open questions

- Horizontal overflow on phones: the Feature list rows are 375-485px wide at 320px (202px past the edge; 132px at 390px). The row summary's description does not truncate, so each fieldset grows (browser, probe of `fieldset.rounded-xl` rows).
- Remove on a link or feature has no confirmation; it can be undone only with "Undo changes", which also drops every other unsaved edit (code `brand-page-editor.tsx`).
- Horizontal overflow of 202px at 320px (browser).
- Horizontal overflow of 132px at 390px (browser).
