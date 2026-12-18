# Temporarily unavailable

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/unavailable` | public | complete | 2026-12-18 | all V2 flags on (port 3100) | anonymous |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/unavailable/page.tsx` | code |
| Who can open it | anyone; guest pages, menus, feedback forms and scan links redirect here while a restaurant's subscription is lapsed past the 7-day grace or suspended (comment `page.tsx:7-11`; routing in Step 5) | code |
| Title | "Temporarily unavailable · Mooko" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | s-maxage=31536000 | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

Tell a guest the restaurant's page is paused without showing any restaurant data; give the owner a way back in.


Every link on the page (390 and 1440 combined):

| Text | Goes to | Region | Opens |
|---|---|---|---|
| Go to mooko.app | / | main |  |
| Sign in to bring it back | /login?next=%2Fdashboard%2Fsettings%2Fbilling | main |  |

## 3. Layout

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 844px | none | none | [default-320.webp](../screenshots/public/unavailable/default-320.webp) |
| 390px | 844px | none | none | [default-390.webp](../screenshots/public/unavailable/default-390.webp) |
| 768px | 1024px | none | none | [default-768.webp](../screenshots/public/unavailable/default-768.webp) |
| 1440px | 900px | none | none | [default-1440.webp](../screenshots/public/unavailable/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| main @0/844 | main @0/900 |

## 4. Style

| Element | Sample | Font size/line-height weight | Colour | Background | Border | Radius | Padding | Shadow | Size at 390 |
|---|---|---|---|---|---|---|---|---|---|
| body | This page is taking a short break The re | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×844 |
| main | This page is taking a short break The re | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 48px 20px | none | 390×844 |
| h1 | This page is taking a short break | Plus Jakarta Sans 24px/32px 700 ls -0.6px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 347×32 |
| bodyText | The restaurant's page is temporarily una | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×72 |
| mutedText | The restaurant's page is temporarily una | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×72 |
| outlineButton | Go to mooko.app | Inter 16px/24px 600 (1440: 14px/20px) | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 1px solid #E7E7E3 (--border) | 12px | 8px 16px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 166×44 |
| textLink | Sign in to bring it back | Inter 15px/22px 600 (1440: 14px/20px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 161×44 |

Icons (lucide, rendered size, count at 390): coffee 28px ×1.

Images at 390:

None found.

Motion at 390 (computed after load): no running CSS animations. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (1). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**main**

- This page is taking a short break
- The restaurant's page is temporarily unavailable. Please ask the staff for the menu or the Wi-Fi, or try again a little later.
- Go to mooko.app
- Own this restaurant? Sign in to bring it back

**aria-labels**: `section: Notifications alt+T`

**Alt texts**: no images

**Placeholders**: none

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Go to mooko.app | link | main | always | → `/` | 166×44 | 149×44 |
| Sign in to bring it back | link | main | always | → `/login?next=/dashboard/settings/billing` | 161×44 | 150×44 |

Role required: none (anonymous). Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

not applicable (no form on this page)

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /unavailable | This page is taking a short break | [default-320.webp](../screenshots/public/unavailable/default-320.webp), [default-390.webp](../screenshots/public/unavailable/default-390.webp), [default-768.webp](../screenshots/public/unavailable/default-768.webp), [default-1440.webp](../screenshots/public/unavailable/default-1440.webp) |

| State | What shows | Source |
|---|---|---|
| loading | Root `src/app/loading.tsx`: `/logo/loader.svg` 80px centred, sr-only "Loading" (route transitions only) | code |
| empty / one item / full | not applicable: no list data | code |
| error | Root `src/app/error.tsx` → `RouteError`; root layout failure → `global-error.tsx` "Something went wrong" / "Mooko couldn't load. Check your connection and try again." with "Try again" and "Homepage" (not rendered: no way to make it fail without changing code) | code |
| offline | Not stored by the service worker; navigation offline shows `/offline` (see offline.md, served-by-worker state) | code `public/sw.js:167-168`, browser |
| no permission / trial ended / suspended | not applicable: public page, no account state | code |

## 9. Data in

not applicable (static page; no queries)

## 10. Data out and side effects

not applicable (the page writes nothing)

## 11. Roles

Everyone sees the same page; there is no role check.

## 12. Accessibility

Heading order (390): h1 "This page is taking a short break".

Landmarks: main.

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | Go to mooko.app | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 2 | a | Sign in to bring it back | outline 1px #111111 @0.5 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | The restaurant's page is temporarily unavailable. | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 400 | Own this restaurant? Sign in to bring it back | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 24px / 700 | This page is taking a short break | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 16px / 600 | Go to mooko.app | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 15px / 600 | Sign in to bring it back | 1 |

Controls under 44px in either dimension at 390: none.

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 216 ms on p "The restaurant's page is temporarily unavailable. Please ask"; 1440px 204 ms on p "The restaurant's page is temporarily unavailable. Please ask".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 159uqo7mb-fgu.js 43, 0sr43olfo6l6t.js 35, 3s8rtw_40qwpw.js 31, 3gd202kmygwbk.js 27, 02z0i5u8d6k87.js 25.

## 14. Tests

`tests/e2e/subscription-lifecycle.spec.ts`, `super-admin.spec.ts` (suspended restaurant lands here).

## 15. Known issues and open questions

None found.
