# Mooko brand page

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/b/mooko` | customer | complete | 2026-12-18 | all V2 flags on (port 3100) | anonymous |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/b/mooko/page.tsx` (static route; `mooko` is a reserved slug, so it wins over `/b/[slug]`) | code |
| Content | `getBrandPage()` (`src/features/brand-page/queries.ts`), one `brand_page` row edited in Super Admin → Mooko page | code |
| Metadata | `brandMetadata` (`src/lib/seo/pages.ts:68`) | code |
| Title | "Mooko: your restaurant, one scan away" | browser |
| Description | "Digital menu, Wi-Fi, opening hours and private guest feedback behind one QR code or NFC tag. Made for restaurants in Pakistan. 30-day free trial." | browser |
| Canonical | https://www.mooko.app/b/mooko | browser |
| Robots | none (indexable) | browser |
| Social image | https://www.mooko.app/og/mooko-brand.png | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | s-maxage=3600, stale-while-revalidate=82800 | browser (local build; Vercel may differ) |
| Framing | SAMEORIGIN / CSP frame-ancestors 'self' | browser |

## 2. Purpose and journey

Mooko's own link page, styled like a guest page so visitors see what theirs could look like.


Every link on the page (390 and 1440 combined):

| Text | Goes to | Region | Opens |
|---|---|---|---|
| Start your free trial | /register | header |  |
| WhatsApp us <phone> | https://wa.me/… | main | new tab |
| Email us support@mooko.app | mailto:support@mooko.app | main |  |
| Plans and pricing PKR, no setup fee | /pricing | main |  |
| How it works Live in about 10 minutes | /#how-it-works | main |  |
| Owner sign in Manage your page | /login | main |  |
| mooko.app | / | footer |  |
| Privacy | /privacy | footer |  |
| Terms | /terms | footer |  |

## 3. Layout

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 1564px | none | none | [default-320.webp](../screenshots/customer/b-mooko/default-320.webp) |
| 390px | 1458px | none | none | [default-390.webp](../screenshots/customer/b-mooko/default-390.webp) |
| 768px | 1354px | none | none | [default-768.webp](../screenshots/customer/b-mooko/default-768.webp) |
| 1440px | 1354px | none | none | [default-1440.webp](../screenshots/customer/b-mooko/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| main @0/1458 | main @0/1354 |
| header @128/366 | header @185/362 |
| section "Talk to us" @526/100 | section "Talk to us" @579/98 |
| nav "Mooko links" @638/202 | nav "Mooko links" @689/196 |
| section "What your guests get" @872/462 | section "What your guests get" @917/288 |
| footer @1374/44 | footer @1245/44 |

Header controls by width:

| Width | Items in order (w×h px) |
|---|---|
| 320px | Start your free trial → /register (280×52) |
| 390px | Start your free trial → /register (350×52) |
| 768px | Start your free trial → /register (526×52) |
| 1440px | Start your free trial → /register (526×52) |

## 4. Style

| Element | Sample | Font size/line-height weight | Colour | Background | Border | Radius | Padding | Shadow | Size at 390 |
|---|---|---|---|---|---|---|---|---|---|
| body | Restaurant software · Made in Pakistan Y | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×1458 |
| main | Restaurant software · Made in Pakistan Y | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×1458 |
| h1 |  | Plus Jakarta Sans 16px/24px 400 ls -0.4px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 126×36 |
| h2 | What your guests get | Plus Jakarta Sans 18px/28px 700 ls -0.45px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×28 |
| bodyText | Restaurant software · Made in Pakistan | Inter 15px/22px 400 (1440: 14px/20px) | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 276×22 |
| mutedText | Restaurant software · Made in Pakistan | Inter 15px/22px 400 (1440: 14px/20px) | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 276×22 |
| primaryButton | Start your free trial | Inter 16px/24px 400 | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 16px | 0px 20px | rgba(17, 17, 17, 0.18) 0px 6px 20px 0px | 350×52 |
| limeButton | WhatsApp us <phone> | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #C7F36B (brand lime) | none | 16px | 16px | none | 169×100 |
| outlineButton | Email us support@mooko.app | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 16px | 16px | none | 169×100 |
| card | Digital menu Photos, prices and search. | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 16px | 16px | none | 350×102 |
| headerBar | Restaurant software · Made in Pakistan Y | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px 20px | none | 390×366 |
| footer | mooko.app Privacy Terms | Inter 13px/18px 400 (1440: 12px/16px) | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px 20px | none | 390×44 |

Icons (lucide, rendered size, count at 390): arrow-right 20px ×1, badge-check 14px ×1, mail 24px ×1, receipt-text 18px ×1, chevron-right 20px ×3, sparkles 18px ×1, log-in 18px ×1, utensils 20px ×1, wifi 20px ×1, message-square-heart 20px ×1, qr-code 20px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /_next/image?url=%2Ficons%2Ficon-192.png&w=96&q=75 | 96x96 | 96x96 | "" (decorative) |  |
| img | /logo/logo.svg | 512x146 | 126x36 | "Mooko" | lazy |

Motion at 390 (computed after load): `span.rise.grid.size-24` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1; `h1.rise.mt-4` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.07s; `p.rise.mt-1.text-sm` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.07s; `p.rise.mt-3.max-w-sm` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.14s; `a.rise.pressable.mt-6` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.21s; `p.rise.mt-2.inline-flex` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1 delay 0.21s. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (3). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- Restaurant software · Made in Pakistan
- Your menu, Wi-Fi, hours and guest feedback behind one QR code or NFC tag. Just like this page.
- Start your free trial
- 30 days free · No card needed · Cancel anytime

**main**

- Restaurant software · Made in Pakistan
- Your menu, Wi-Fi, hours and guest feedback behind one QR code or NFC tag. Just like this page.
- Start your free trial
- 30 days free · No card needed · Cancel anytime
- WhatsApp us
- <phone>
- Email us
- support@mooko.app
- Plans and pricing
- PKR, no setup fee
- How it works
- Live in about 10 minutes
- Owner sign in
- Manage your page
- What your guests get
- Digital menu
- Photos, prices and search. Update it in seconds.
- Wi-Fi in one tap
- No more spelling out the password.
- Private feedback
- Hear about problems before they become reviews.
- QR and NFC
- Print-ready table cards. Codes never need reprinting.
- mooko.app
- Privacy
- Terms

**footer**

- mooko.app
- Privacy
- Terms

**aria-labels**: `section: Talk to us`, `nav: Mooko links`, `section: Notifications alt+T`

**Alt texts**: "", "Mooko"

**Placeholders**: none

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Start your free trial | link | header | always | navigates to `/register` | 350×52 | 526×52 |
| WhatsApp us <phone> | link | main | always | navigates to `https://wa.me/…` (new tab) | 169×100 | 257×98 |
| Email us support@mooko.app | link | main | always | navigates to `mailto:support@mooko.app` | 169×100 | 257×98 |
| Plans and pricing PKR, no setup fee | link | main | always | navigates to `/pricing` | 348×66 | 524×64 |
| How it works Live in about 10 minutes | link | main | always | navigates to `/#how-it-works` | 348×66 | 524×64 |
| Owner sign in Manage your page | link | main | always | navigates to `/login` | 348×66 | 524×64 |
| mooko.app | link | footer | always | navigates to `/` | 69×44 | 63×44 |
| Privacy | link | footer | always | navigates to `/privacy` | 46×44 | 42×44 |
| Terms | link | footer | always | navigates to `/terms` | 38×44 | 35×44 |

Role required: none (anonymous). Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

not applicable (no form on this page)

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /b/mooko |  | [default-320.webp](../screenshots/customer/b-mooko/default-320.webp), [default-390.webp](../screenshots/customer/b-mooko/default-390.webp), [default-768.webp](../screenshots/customer/b-mooko/default-768.webp), [default-1440.webp](../screenshots/customer/b-mooko/default-1440.webp) |
| flags-off | 390, 1440 | 200 /b/mooko |  | [flags-off-390.webp](../screenshots/customer/b-mooko/flags-off-390.webp), [flags-off-1440.webp](../screenshots/customer/b-mooko/flags-off-1440.webp) |

| State | What shows | Source |
|---|---|---|
| flag off | identical | browser |

## 9. Data in

`brand_page` row (title, subtitle, intro, links, sections).

## 10. Data out and side effects

not applicable (the page writes nothing)

## 11. Roles

Everyone sees the same page; there is no role check.

## 12. Accessibility

Heading order (390): h1 "" → h2 "What your guests get".

Landmarks: main, header, section "Talk to us", nav "Mooko links", section "What your guests get", footer.

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | Start your free trial | outline 2px #111111 |
| 2 | a | WhatsApp us <phone> | outline 2px #111111 |
| 3 | a | Email us support@mooko.app | outline 2px #111111 |
| 4 | a | Plans and pricing PKR, no setup fee | outline 2px #111111 |
| 5 | a | How it works Live in about 10 minutes | outline 2px #111111 |
| 6 | a | Owner sign in Manage your page | outline 2px #111111 |
| 7 | a | mooko.app | outline 1px #111111 @0.5 |
| 8 | a | Privacy | outline 1px #111111 @0.5 |
| 9 | a | Terms | outline 1px #111111 @0.5 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 400 | Restaurant software · Made in Pakistan | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 13px / 400 | 30 days free · No card needed · Cancel anytime | 4 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 400 | support@mooko.app | 4 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | Photos, prices and search. Update it in seconds. | 4 |
| 7.44 | yes | #3F4A28 (hard-coded) | #C7F36B (brand lime) | 13px / 400 | <phone> | 1 |
| 8.17 | yes | #4B4B4A (hard-coded) | #F7F7F5 (--background) | 16px / 400 | Your menu, Wi-Fi, hours and guest feedback behind | 1 |
| 14.8 | yes | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 16px / 600 | WhatsApp us | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 18px / 700 | What your guests get | 1 |
| 18.88 | yes | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 18px / 600 | Start your free trial | 1 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 16px / 600 | Email us | 5 |

Controls under 44px in either dimension at 390: "Terms" 38×44 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 144 ms on p "Your menu, Wi-Fi, hours and guest feedback behind one QR cod"; 1440px 176 ms on p "Your menu, Wi-Fi, hours and guest feedback behind one QR cod".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 159uqo7mb-fgu.js 43, 0sr43olfo6l6t.js 35, 3s8rtw_40qwpw.js 31, 29f-0ek93s6-4.js 28, 3gd202kmygwbk.js 27.

## 14. Tests

`tests/unit/brand-page.test.ts`; `super-admin.spec.ts` (opt-in edit test).

## 15. Known issues and open questions

- The h1 contains only the logo image (no text): the accessible name comes from the image's alt text (browser heading text empty).
