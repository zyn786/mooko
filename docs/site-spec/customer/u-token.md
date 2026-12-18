# Stop offers (unsubscribe)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/u/[token]` | customer | complete | 2026-12-18 | all V2 flags on (port 3100); requires `V2_BROADCASTS` | anonymous |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/u/[token]/page.tsx`, button `src/features/broadcasts/components/unsubscribe-button.tsx` | code |
| Who can open it | anyone with the link; the token is one broadcast message's id (RPC `broadcast_unsubscribe_target`: `notifications` row with rule `broadcast` and a customer recipient) | code |
| Flags | `V2_BROADCASTS` off → 404 (browser) | code, browser |
| Redirects in | `GET /api/unsubscribe/<id>` → 303 here | code |
| Title | "Stop offers · Mooko" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

Let a guest stop one café's offers on one channel with one tap.


Every link on the page (390 and 1440 combined):

| Text | Goes to | Region | Opens |
|---|---|---|---|
| Go to Bc Cafe | /b/bc-cafe-1797453023889 | main |  |

## 3. Layout

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 844px | none | none | [default-320.webp](../screenshots/customer/u-token/default-320.webp) |
| 390px | 844px | none | none | [default-390.webp](../screenshots/customer/u-token/default-390.webp) |
| 768px | 1024px | none | none | [default-768.webp](../screenshots/customer/u-token/default-768.webp) |
| 1440px | 900px | none | none | [default-1440.webp](../screenshots/customer/u-token/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| main @0/844 | main @0/900 |
| header @24/22 | header @24/22 |

## 4. Style

| Element | Sample | Font size/line-height weight | Colour | Background | Border | Radius | Padding | Shadow | Size at 390 |
|---|---|---|---|---|---|---|---|---|---|
| body | Stop offers from Bc Cafe? You won't get | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×844 |
| main | Stop offers from Bc Cafe? You won't get | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px | none | 390×844 |
| h1 | Stop offers from Bc Cafe? | Plus Jakarta Sans 20px/28px 700 ls -0.5px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 300×28 |
| bodyText | You won't get offers or news from Bc Caf | Inter 15px/22px 400 (1440: 14px/20px) | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 300×66 |
| mutedText | You won't get offers or news from Bc Caf | Inter 15px/22px 400 (1440: 14px/20px) | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 300×66 |
| primaryButton | Stop offers | Inter 16px/24px 600 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 12px | 8px 16px | none | 300×48 |
| headerBar |  | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×22 |

Icons (lucide, rendered size, count at 390): none.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo.svg | 512x146 | 77x22 | "Mooko" | lazy |

Motion at 390 (computed after load): no running CSS animations. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (2). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**



**main**

- Stop offers from Bc Cafe?
- You won't get offers or news from Bc Cafe by email any more. Your profile, stamps and rewards stay as they are.
- Stop offers
- Go to Bc Cafe

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- Link not found
- This unsubscribe link isn't valid. You can turn offers off on your loyalty card or order page.
- Error 404
- Page not found
- This link doesn't go anywhere. It may have been mistyped, or the page has moved.
- Owner dashboard
- Done.
- won't send you offers
- any more.

**aria-labels**: `section: Notifications alt+T`

**Alt texts**: "Mooko"

**Placeholders**: none

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Stop offers | button | main | always | POST `/api/unsubscribe/<id>` → "Done. <café> won't send you offers <how> any more." | 300×48 | 358×48 |
| Go to Bc Cafe | link | main | always | → café page | 300×44 | 358×44 |

Role required: none (anonymous). Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

not applicable (no form on this page)

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /u/<message id> | Stop offers from Bc Cafe? | [default-320.webp](../screenshots/customer/u-token/default-320.webp), [default-390.webp](../screenshots/customer/u-token/default-390.webp), [default-768.webp](../screenshots/customer/u-token/default-768.webp), [default-1440.webp](../screenshots/customer/u-token/default-1440.webp) |
| invalid-token | 390, 1440 | 200 /u/<phone> | Link not found | [invalid-token-390.webp](../screenshots/customer/u-token/invalid-token-390.webp), [invalid-token-1440.webp](../screenshots/customer/u-token/invalid-token-1440.webp) |
| flags-off | 390, 1440 | 404 /u/<message id> | Page not found | [flags-off-390.webp](../screenshots/customer/u-token/flags-off-390.webp), [flags-off-1440.webp](../screenshots/customer/u-token/flags-off-1440.webp) |
| stopped | 390 | 200 /u/<message id> | Stop offers from Bc Cafe? | [stopped-390.webp](../screenshots/customer/u-token/stopped-390.webp) |

| State | What shows | Source |
|---|---|---|
| valid link | "Stop offers from <café>?" / "You won't get offers or news from <café> by email any more. Your profile, stamps and rewards stay as they are." (default) | browser |
| stopped | button replaced by the confirmation (state stopped, local data) | browser |
| invalid link | "Link not found" / "This unsubscribe link isn't valid. You can turn offers off on your loyalty card or order page." | browser |
| flag off | 404 | browser |

## 9. Data in

`getUnsubscribeTarget(token)` after a UUID check (`page.tsx:31-33`).

## 10. Data out and side effects

The API revokes that channel's consent for that café only (07-emails-and-notifications.md).

## 11. Roles

Everyone sees the same page; there is no role check.

## 12. Accessibility

Heading order (390): h1 "Stop offers from Bc Cafe?".

Landmarks: main, header.

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | button | Stop offers | shadow #111111 @0.5 0px 0px 0px 3px, |
| 2 | a | Go to Bc Cafe | outline 1px #111111 @0.5 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | You won't get offers or news from Bc Cafe by email | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 500 | Go to Bc Cafe | 1 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 20px / 700 | Stop offers from Bc Cafe? | 1 |
| 18.88 | yes | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 16px / 600 | Stop offers | 1 |

Controls under 44px in either dimension at 390: none.

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 228 ms on p "You won't get offers or news from Bc Cafe by email any more."; 1440px 344 ms on p "You won't get offers or news from Bc Cafe by email any more.".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 2ljnh9juvzgid.js 54, 0-bv3-i-cdmfk.js 40, 0sr43olfo6l6t.js 35, 3s8rtw_40qwpw.js 31, 43hd2dzxqhmbh.js 27.

## 14. Tests

`tests/unit/broadcasts.test.ts`, `tests/unit/customers.test.ts`, `supabase/tests/broadcasts_smoke.sql`, `notifications_smoke.sql`. No e2e test opens `/u/<id>`.

## 15. Known issues and open questions

None found.
