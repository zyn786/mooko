# You're offline

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/offline` | public | complete | 2026-12-18 | all V2 flags on (port 3100) | anonymous |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/offline/page.tsx`, `reload-button.tsx` | code |
| Layout | root layout only (no marketing shell) | code |
| Who can open it | anyone; precached by the service worker and returned for failed navigations (09-pwa-and-caching.md) | code |
| Title | "You're offline · Mooko" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | s-maxage=31536000 | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

Tell the person the connection is gone and that nothing was sent; offer a reload.


## 3. Layout

Centred column: logo, 56px muted circle with `wifi-off` icon, h1, paragraph, "Try again" button. Inline styles duplicate the key sizes so it stays readable without the stylesheet (`page.tsx:9-12`).

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 844px | none | none | [default-320.webp](../screenshots/public/offline/default-320.webp) |
| 390px | 844px | none | none | [default-390.webp](../screenshots/public/offline/default-390.webp) |
| 768px | 1024px | none | none | [default-768.webp](../screenshots/public/offline/default-768.webp) |
| 1440px | 900px | none | none | [default-1440.webp](../screenshots/public/offline/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| main @0/844 | main @0/900 |

## 4. Style

| Element | Sample | Font size/line-height weight | Colour | Background | Border | Radius | Padding | Shadow | Size at 390 |
|---|---|---|---|---|---|---|---|---|---|
| body | You're offline Mooko needs an internet c | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×844 |
| main | You're offline Mooko needs an internet c | system-ui 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px | none | 390×844 |
| h1 | You're offline | Plus Jakarta Sans 24px/32px 700 ls -0.6px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 146×32 |
| bodyText | Mooko needs an internet connection to sh | system-ui 16px/24px 400 | #777C73 (hard-coded) | #000000 @0 (transparent) | none | 0px | 0px | none | 342×96 |
| mutedText | Mooko needs an internet connection to sh | system-ui 16px/24px 400 | #777C73 (hard-coded) | #000000 @0 (transparent) | none | 0px | 0px | none | 342×96 |
| primaryButton | Try again | system-ui 16px/24px 600 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 12px | 0px 24px | none | 114×48 |

Icons (lucide, rendered size, count at 390): wifi-off 24px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo.svg | 512x146 | 84x24 | "Mooko" | lazy |

Motion at 390 (computed after load): no running CSS animations. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (1). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**main**

- You're offline
- Mooko needs an internet connection to show menus and save changes. Nothing was sent while you were offline. Check your connection and try again.
- Try again

**aria-labels**: `section: Notifications alt+T`

**Alt texts**: "Mooko"

**Placeholders**: none

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Try again | button | main | always | `window.location.reload()` | 114×48 | 106×48 |

Role required: none (anonymous). Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

not applicable (no form on this page)

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /offline | You're offline | [default-320.webp](../screenshots/public/offline/default-320.webp), [default-390.webp](../screenshots/public/offline/default-390.webp), [default-768.webp](../screenshots/public/offline/default-768.webp), [default-1440.webp](../screenshots/public/offline/default-1440.webp) |
| served-by-worker | 390 | 200 /pricing (offline navigation to /pricing; worker answered with: You're offline · Mooko) | You're offline | [served-by-worker-390.webp](../screenshots/public/offline/served-by-worker-390.webp) |

| State | What shows | Source |
|---|---|---|
| loading | Root `src/app/loading.tsx`: `/logo/loader.svg` 80px centred, sr-only "Loading" (route transitions only) | code |
| empty / one item / full | not applicable: no list data | code |
| error | Root `src/app/error.tsx` → `RouteError`; root layout failure → `global-error.tsx` "Something went wrong" / "Mooko couldn't load. Check your connection and try again." with "Try again" and "Homepage" (not rendered: no way to make it fail without changing code) | code |
| offline | Not stored by the service worker; navigation offline shows `/offline` (see offline.md, served-by-worker state) | code `public/sw.js:167-168`, browser |
| no permission / trial ended / suspended | not applicable: public page, no account state | code |
| served by the worker | an offline navigation to `/pricing` returned this page (browser state served-by-worker: title "You're offline · Mooko") | browser |

## 9. Data in

not applicable (static page; no queries)

## 10. Data out and side effects

not applicable (the page writes nothing)

## 11. Roles

Everyone sees the same page; there is no role check.

## 12. Accessibility

Heading order (390): h1 "You're offline".

Landmarks: main.

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | button | Try again | shadow #111111 @0.5 0px 0px 0px 3px, |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 3.98 | **no** | #777C73 (hard-coded) | #F7F7F5 (--background) | 16px / 400 | Mooko needs an internet connection to show menus a | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 24px / 700 | You're offline | 1 |
| 18.88 | yes | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 16px / 600 | Try again | 1 |

Controls under 44px in either dimension at 390: none.

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 216 ms on p "Mooko needs an internet connection to show menus and save ch"; 1440px 212 ms on p "Mooko needs an internet connection to show menus and save ch".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 0sr43olfo6l6t.js 35, 0n31570ldxhv7.js 18, 3l7xyu20gtf0k.js 13, 2cx_0_gug3yww.js 11, 3fi-_7m6td-67.js 9.

## 14. Tests

`tests/e2e/pwa.spec.ts` ("offline: pages fall back to the offline screen").

## 15. Known issues and open questions

- Paragraph colour is an inline hard-coded `#777C73` (not the muted token `#6B6B6B`), measured 3.98:1 on `#F7F7F5`, below AA for 16px text (`page.tsx:34`).
- Contrast 3.98:1 for 16px text "Mooko needs an internet connection to show menus a" (#777C73 on #F7F7F5), below AA (browser, 390).
