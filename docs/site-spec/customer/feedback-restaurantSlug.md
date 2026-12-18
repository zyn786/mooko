# Feedback form (guest)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/feedback/[restaurantSlug]` | customer | complete | 2026-12-18 | all V2 flags on (port 3100) | anonymous |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/feedback/[restaurantSlug]/page.tsx`, form `src/features/feedback/components/feedback-form.tsx` (also used in the café page's feedback sheet) | code |
| Who can open it | anyone; 404 content when the café's `feedback` section is off | code `page.tsx:31` |
| Flags | none (flags-off identical) | browser |
| Metadata | title "Feedback · <café>", noindex | code, browser |
| Framing | `SAMEORIGIN` / `frame-ancestors 'self'` (the dashboard preview frames it) | browser |
| Title | "Feedback · Caffé Praha · Mooko" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | SAMEORIGIN / CSP frame-ancestors 'self' | browser |

## 2. Purpose and journey

Collect a private rating and note for the café with the guest's name and phone, then show every guest the Google review link (no review gating). Primary action: "Send feedback".

|  |  |
|---|---|
| Arrives from | café page Feedback tile (sheet) or a direct link |
| Exits | close (X) → café page; after sending: "Done"/back to the café, Google review link |

Every link on the page (390 and 1440 combined):

| Text | Goes to | Region | Opens |
|---|---|---|---|
| Close feedback and go back to Caffé Praha | /b/cafe-praha | header |  |
| Powered by | / | footer |  |

## 3. Layout

Header bar: café name pill and a close button ("Close feedback and go back to <café>"). Form groups: **rating** ("How was your visit?", five star buttons, rating word badge such as "4 / 5 · Really good", optional "What stood out" chips Food, Service, Vibe, Space); **contact** (name and phone side by side from 360px); **note** (textarea); **photo** (optional; library or camera); privacy line; submit. After sending: "Thanks, <name>!" panel with the Google review bar when the café has one.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 953px | none | none | [default-320.webp](../screenshots/customer/feedback-restaurantSlug/default-320.webp) |
| 390px | 847px | none | none | [default-390.webp](../screenshots/customer/feedback-restaurantSlug/default-390.webp) |
| 768px | 1024px | none | none | [default-768.webp](../screenshots/customer/feedback-restaurantSlug/default-768.webp) |
| 1440px | 900px | none | none | [default-1440.webp](../screenshots/customer/feedback-restaurantSlug/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| main @0/847 | main @0/900 |
| header @0/57 | header @25/57 |
| footer @787/60 | footer @801/60 |

Header controls by width:

| Width | Items in order (w×h px) |
|---|---|
| 320px | Close feedback and go back to Caffé Praha → /b/cafe-praha (44×44) |
| 390px | Close feedback and go back to Caffé Praha → /b/cafe-praha (44×44) |
| 768px | Close feedback and go back to Caffé Praha → /b/cafe-praha (44×44) |
| 1440px | Close feedback and go back to Caffé Praha → /b/cafe-praha (44×44) |

## 4. Style

| Element | Sample | Font size/line-height weight | Colour | Background | Border | Radius | Padding | Shadow | Size at 390 |
|---|---|---|---|---|---|---|---|---|---|
| body | Caffé Praha How was your visit? Tap a st | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×847 |
| main | Caffé Praha How was your visit? Tap a st | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×847 |
| h1 | How was your visit? | Plus Jakarta Sans 16px/24px 600 ls -0.4px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 142×24 |
| bodyText | Tap a star | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 61×24 |
| mutedText | Only Caffé Praha sees your note, name, p | Inter 13px/17.875px 400 (1440: 12px/16.5px) | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px 4px | none | 350×36 |
| limeButton | Send Private Feedback | Inter 16px/24px 600 | #111111 (brand black / --foreground) | #C7F36B (brand lime) | none | 12px | 8px 12px | #000000 @0.1 0px 0px 0px 1px inset, rgba(0, 0, 0, 0) 0px 0px 0px 0px | 350×52 |
| outlineButton | Food | Inter 13px/18px 500 (1440: 12px/16px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 3.35544e+07px | 0px 4px | none | 78×44 |
| input | 1 star – Needs attention | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 50% | 0px | none | 1×1 |
| label |  | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 57×44 |
| card | Show us what you mean Upload a photo | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF @0.6 (hard-coded) | 2px dashed #D4D4CE (--input) | 16px | 16px | none | 350×114 |
| headerBar | Caffé Praha | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px 20px 12px | none | 390×57 |
| footer | Powered by | Inter 13px/18px 400 (1440: 12px/16px) | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px 0px 16px | none | 390×60 |
| badge | Caffé Praha | Inter 13px/18px 600 (1440: 12px/16px) | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 3.35544e+07px | 4px 12px | none | 112×28 |

Icons (lucide, rendered size, count at 390): x 20px ×1, star 20px ×5, utensils 14px ×1, concierge-bell 14px ×1, eighth-notes 14px ×1, armchair 14px ×1, user 16px ×1, phone 16px ×1, image-plus 16px ×1, upload 16px ×1, lock 14px ×1, send 16px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo.svg | 512x146 | 53x15 | "Mooko" | lazy |

Motion at 390 (computed after load): no running CSS animations. Transitions: color, background-color, border-color, outline-color, text-d 0.15s cubic-bezier(0.4, 0, 0.2, 1) (9); border-color, box-shadow 0.15s cubic-bezier(0.4, 0, 0.2, 1) (3); opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (2). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- Caffé Praha

**main**

- Caffé Praha
- How was your visit?
- Tap a star
- Overall experience (required)
- Food
- Service
- Vibe
- Space
- Your name *
- Phone number *
- Note for the team (optional)
- Photo (optional)
- Show us what you mean
- Upload
- a photo
- Only Caffé Praha sees your note, name, phone and photo. Your star rating counts toward its average.
- Leave this empty
- Send Private Feedback
- Powered by

**footer**

- Powered by

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- Tap a star to rate your visit.
- Please enter your name and phone number.
- / 5 ·
- Really good
- Thanks,
- Sana
- Your note was sent privately to
- . It's never posted publicly.
- / 5
- · Delivered privately
- Back to
- Chai Adda

**aria-labels**: `a: Close feedback and go back to Caffé Praha`, `input: 1 star – Needs attention`, `input: 2 stars – Could be better`, `input: 3 stars – Good`, `input: 4 stars – Really good`, `input: 5 stars – Loved it!`, `div: What stood out (optional)`, `section: Notifications alt+T`

**Alt texts**: "Mooko"

**Placeholders**: contactPhone: 03xx xxxxxxx; message: What went well, what could be better…

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Close feedback and go back to Caffé Praha | link | header | always | → café page | 44×44 | 44×44 |
| 1 star – Needs attention | input (radio) | main | always | star radio (sr-only input; the 1/5 width label is the tap target) | 1×1 | 1×1 |
| 2 stars – Could be better | input (radio) | main | always | star radio (sr-only input; the 1/5 width label is the tap target) | 1×1 | 1×1 |
| 3 stars – Good | input (radio) | main | always | star radio (sr-only input; the 1/5 width label is the tap target) | 1×1 | 1×1 |
| 4 stars – Really good | input (radio) | main | always | star radio (sr-only input; the 1/5 width label is the tap target) | 1×1 | 1×1 |
| 5 stars – Loved it! | input (radio) | main | always | star radio (sr-only input; the 1/5 width label is the tap target) | 1×1 | 1×1 |
| Food | button | main | always | "What stood out" toggle chip | 78×44 | 122×44 |
| Service | button | main | always | "What stood out" toggle chip | 78×44 | 122×44 |
| Vibe | button | main | always | "What stood out" toggle chip | 78×44 | 122×44 |
| Space | button | main | always | "What stood out" toggle chip | 78×44 | 122×44 |
| contactName | input (text) | main | always |  | 119×46 | 207×46 |
| contactPhone | input (tel) | main | always |  | 119×46 | 207×46 |
| message | textarea | main | always |  | 350×112 | 526×112 |
| (no name) | input (file) | main | always |  | 1×1 | 1×1 |
| Upload a photo | button | main | always | file input (JPG, PNG, WebP), resized in the browser | 314×44 | 490×44 |
| mk_trap_7f3 | input (text) | main | always |  | 215×24 | 215×24 |
| Send Private Feedback | button | main | always | client checks, then `submitFeedback` | 350×52 | 526×52 |
| Powered by | link | footer | always | navigates to `/` | 133×44 | 124×44 |

Role required: none (anonymous). Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

Client checks first (`feedback-form.tsx:116-124`), then the server action `submitFeedback` (`src/features/feedback/public-actions.ts:43-134`) with `submitFeedbackSchema` (`src/features/feedback/schemas.ts:20-47`).

| Field | Type | Required | Rule and message | Max | Where |
|---|---|---|---|---|---|
| `overall` | 5 star radios | yes | 1-5: client "Tap a star to rate your visit."; server "Choose 1 to 5 stars." | — | client + server |
| `food`, `service`, `atmosphere` | optional ratings | no | 0-5, 0 = not rated | — | server |
| `highlights` | chips | no | subset of food, service, vibe, space (DB check) | 4 | server + DB |
| `contactName` "Your name *" | text | yes | "Enter your name." | 80 | client + server |
| `contactPhone` "Phone number *" | tel | yes | "Enter your phone number so the restaurant can reach you."; client summary "Please enter your name and phone number." | — | client + server (`optionalPhone`) |
| `message` "Note for the team (optional)", placeholder "What went well, what could be better…" | textarea | no | ≤2000 | 2000 | client + server |
| photo | file `image/jpeg,png,webp` (`capture=environment` for the camera) | no | resized to ≤1280px and ≤950 KB in the browser (`src/lib/image-prep.ts:15-24`); server rejects >1 MB or bytes that are not JPG/PNG/WebP: "That photo couldn't be used. Try a JPG or PNG." | 1 MB | client + server |
| `requestId` | hidden | yes | idempotency key | — | server |
| honeypot `website` | hidden | empty | filled → pretend success | — | server |
| Turnstile | widget | only with a site key | `CAPTCHA_FAILED` | — | server |

Server messages: "Please check the form.", "Feedback is unavailable right now.", "You've sent several messages already. Please try again later." (5 per hour per visitor session and café, 30 per hour per IP and café, 100 per hour per IP), "This restaurant isn't accepting feedback right now.", "We couldn't upload your photo. Remove it or try again.", "We couldn't send your feedback. Please try again.".

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /feedback/cafe-praha | How was your visit? | [default-320.webp](../screenshots/customer/feedback-restaurantSlug/default-320.webp), [default-390.webp](../screenshots/customer/feedback-restaurantSlug/default-390.webp), [default-768.webp](../screenshots/customer/feedback-restaurantSlug/default-768.webp), [default-1440.webp](../screenshots/customer/feedback-restaurantSlug/default-1440.webp) |
| errors | 390, 1440 | 200 /feedback/cafe-praha | How was your visit? | [errors-390.webp](../screenshots/customer/feedback-restaurantSlug/errors-390.webp), [errors-1440.webp](../screenshots/customer/feedback-restaurantSlug/errors-1440.webp) |
| rated | 390, 1440 | 200 /feedback/cafe-praha | How was your visit? | [rated-390.webp](../screenshots/customer/feedback-restaurantSlug/rated-390.webp), [rated-1440.webp](../screenshots/customer/feedback-restaurantSlug/rated-1440.webp) |
| sent | 390 | 200 /feedback/cafe-praha (submitted with invented guest details (local DB only; no mail provider configured locally)) |  | [sent-390.webp](../screenshots/customer/feedback-restaurantSlug/sent-390.webp) |
| small-cafe | 390, 1440 | 200 /feedback/chai-adda-1797458327910 | How was your visit? | [small-cafe-390.webp](../screenshots/customer/feedback-restaurantSlug/small-cafe-390.webp), [small-cafe-1440.webp](../screenshots/customer/feedback-restaurantSlug/small-cafe-1440.webp) |
| flags-off | 390, 1440 | 200 /feedback/cafe-praha | How was your visit? | [flags-off-390.webp](../screenshots/customer/feedback-restaurantSlug/flags-off-390.webp), [flags-off-1440.webp](../screenshots/customer/feedback-restaurantSlug/flags-off-1440.webp) |

| State | What shows | Source |
|---|---|---|
| first rating | badge shows the rating word (state rated: 4 stars, "Really good") | browser |
| errors | "Tap a star to rate your visit." and "Please enter your name and phone number." with focus moved to the first problem (state errors) | browser, code `feedback-form.tsx:119-124` |
| sent | "Thanks, Sana!" panel, review prompt shown regardless of rating (state sent; local DB only) | browser |
| missing or unpublished café, or restaurant status suspended/pending/archived | `notFound()` → café 404 "This page isn't available" (`src/app/b/[slug]/not-found.tsx`) | code `queries.ts:62, 116`, browser states restaurant-suspended, unknown-slug |
| subscription lapsed past grace, or subscription suspended | redirect to `/unavailable` | code `queries.ts:65-66, 117`, browser state subscription-lapsed |
| loading | `FormSkeleton` (`page.tsx`) | code |
| offline | not cached; offline navigation shows `/offline`; a send while offline fails with the server-action error (no queue) | code |

## 9. Data in

`getPublicRestaurant` (`src/features/public-page/queries.ts:46-117`): `restaurants` row by slug (`status = 'active'` and `is_published`, else **not found**), then `has_active_subscription` via `getEntitlement` (`src/lib/subscriptions/entitlement.ts`; fails closed), then RPCs `restaurant_wifi_ssid` and `restaurant_public_rating`; `"use cache"` with `cacheLife({ stale: 30, revalidate: 60, expire: 86400 })` and tags per slug and restaurant id, so an owner's change or a status change shows within about a minute unless an action revalidates the tag

## 10. Data out and side effects

`submitFeedback`: rate-limit rows; optional photo upload to the private bucket `feedback-photos` (removed again if the insert fails); insert into `feedback` (rating, sub-ratings, highlights, message, contact name and phone) with the service-role client; then `notifyNewFeedback` after the response (email to owners and managers per alert settings; 07-emails-and-notifications.md). `Tracker` posts one anonymous view per page load and delegated clicks on `data-track` elements to `/api/events` (`src/features/engagement/components/tracker.tsx`; no cookies, no identifiers).

## 11. Roles

Anyone. The guest's contact details are visible to the café's owners and managers only (never to Super Admin, `mooko-admin-feedback-privacy`).

## 12. Accessibility

Heading order (390): h1 "How was your visit?".

Landmarks: main, header, footer.

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | Close feedback and go back to Caffé Praha | outline 1px #111111 @0.5 |
| 2 | input | 1 star – Needs attention | outline 1px #111111 @0.5 |
| 3 | button | Food | outline 1px #111111 @0.5 |
| 4 | button | Service | outline 1px #111111 @0.5 |
| 5 | button | Vibe | outline 1px #111111 @0.5 |
| 6 | button | Space | outline 1px #111111 @0.5 |
| 7 | input | contactName | none |
| 8 | input | contactPhone | none |
| 9 | textarea | message | shadow #111111 @0.2 0px 0px 0px 3px, |
| 10 | button | Upload a photo | outline 1px #111111 @0.5 |
| 11 | button | Send Private Feedback | shadow #111111 @0.5 0px 0px 0px 3px inse |
| 12 | a | Powered by | outline 1px #111111 @0.5 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.8 | yes | #6B6B6B (--muted-foreground) | #F3F3F1 (hard-coded) | 13px / 400 | Tap a star | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 400 | (optional) | 2 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 13px / 400 | Only Caffé Praha sees your note, name, phone and p | 2 |
| 5.18 | yes | #6B6B6B (--muted-foreground) | #FCFCFB (hard-coded) | 15px / 400 | Show us what you mean | 1 |
| 14.8 | yes | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 16px / 600 | Send Private Feedback | 1 |
| 16.99 | yes | #111111 (brand black / --foreground) | #F3F3F1 (hard-coded) | 16px / 600 | How was your visit? | 1 |
| 16.99 | yes | #111111 (brand black / --foreground) | #F3F3F1 (hard-coded) | 16px / 400 | Overall experience (required) | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 15px / 500 | Your name * | 4 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 13px / 600 | Caffé Praha | 1 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 13px / 500 | Food | 4 |

Controls under 44px in either dimension at 390: "1 star – Needs attention" 1×1, "2 stars – Could be better" 1×1, "3 stars – Good" 1×1, "4 stars – Really good" 1×1, "5 stars – Loved it!" 1×1, "" 1×1, "" 1×1, "mk_trap_7f3" 215×24 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 292 ms on span "Only Caffé Praha sees your note, name, phone and photo. Your"; 1440px 160 ms on span "Only Caffé Praha sees your note, name, phone and photo. Your".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 2ljnh9juvzgid.js 54, 159uqo7mb-fgu.js 43, 0-bv3-i-cdmfk.js 40, 0sr43olfo6l6t.js 35, 3s8rtw_40qwpw.js 31.

## 14. Tests

`tests/e2e/feedback.spec.ts`, `tests/e2e/guest-experience.spec.ts`, `tests/e2e/journeys.spec.ts`, `tests/unit/feedback-schema.test.ts`. Not covered: photo size limits, rate-limit messages.

## 15. Known issues and open questions

- The contact inputs show no focus ring on the input itself (browser focus order, 390); the ring is drawn on the surrounding field box via focus-within (`FIELD_BOX`), so it was not measured here.
- Unknown, unpublished and suspended cafés answer **HTTP 200** with the not-found content (browser: status 200 on `/b/no-such-cafe`), because `notFound()` runs inside a Suspense boundary after the response has started streaming. Search engines and link checkers see a normal page.
