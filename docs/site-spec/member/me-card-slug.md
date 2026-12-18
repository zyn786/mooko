# Loyalty card (member)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/me/card/[slug]` | member | complete | 2026-12-18 | all V2 flags on (port 3100); requires `V2_LOYALTY` | anonymous; local test guests (see `me.md`) |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/me/card/[slug]/page.tsx`; `join-card-button.tsx`, `live-code.tsx`, `stamp-dots.tsx` in `src/features/loyalty/components/` | code |
| Who can open it | anyone; content depends on the `mooko_customer` cookie | code |
| Flags | `V2_LOYALTY` off → 404 (browser flags-off: 404). `V2_ANALYTICS` on: opening a card records a visit (`recordVisit(r.id, "card")`, once a day) after the response. `V2_BROADCASTS` on: "Offers by email" card | code, browser |
| Metadata | title "Loyalty card", noindex nofollow | code, browser |
| Café gate | `getPublicRestaurant(slug)` not active → 404 (generic "Page not found", status 200 in the browser) | code `page.tsx:52-53`, browser state unknown-cafe |
| Title | "Loyalty card · Mooko" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

One café's stamp card: join it, see stamps and rewards, and show the rotating code that staff scan to add a stamp or hand over a reward. Primary action: "Get my card", then showing the code.

|  |  |
|---|---|
| Arrives from | the café page's loyalty teaser, the wallet list on `/me`, web push notifications |
| Exits | back link "<café>" → `/b/<slug>`; "My profile" → `/me`; "confirm your WhatsApp number" → `/me`; "See your other cards" → `/me` |

Every link on the page (390 and 1440 combined):

| Text | Goes to | Region | Opens |
|---|---|---|---|
| My profile | /me | header |  |
| Caffé Praha | /b/cafe-praha | main |  |
| How we use your data | /privacy#customer-profiles | main |  |

## 3. Layout

Header: logo and "My profile" link. Back link with the café name. From 768px two columns (card and rewards left, code and settings right); phones one column.

- **Join card** (no card yet, offer active): "<café> loyalty card", h1 headline, empty stamp circles, perks list ("Plus <reward> when you confirm your WhatsApp number.", "Plus <reward> in your birthday month.") when the café has those perks, the cookie note ("Free. Getting the card creates a Mooko profile on this browser (one cookie, no ads, no tracking). You can delete it at any time." or, with a profile, "The card is saved to your Mooko profile on this browser."), "How we use your data", "Get my card" (48px, full width).
- **Card** (black panel, 24px radius): café name, h1 headline — "After <n> visits: <reward>" or "Buy <n> <item>, get <reward>" (`offerHeadline`, `src/lib/engines/loyalty/core.ts`) — a white inset with stamp circles (36px, lime with a check when collected, dashed when not; one image label "<n> of <m> stamps") and "<n> of <m> stamps · <k> card(s) filled".
- **Your rewards** (only with rewards ready): gift rows "<reward>" / "Use by <day month>" (Asia/Karachi), then "To use a reward, first confirm your WhatsApp number." (unverified) or "Show the code below at the counter to use a reward.".
- **At the counter**: "Show this to staff after you order. They add your stamp. The code changes every few minutes.", a QR (max 240px, alt "Your card's QR code") and "Or tell staff this code" with the 6-character code in mono. Codes live 5 minutes; a new one loads every 4.5 minutes and when the tab becomes visible; one code gives one stamp.
- **Push opt-in** (after the first stamp, when web push keys are configured; not rendered locally) and **Offers by email**.

**How stamps and rewards work for the guest** (from the counter side, `counter-loyalty.tsx`): staff scan or type the code, see "<n> of <m> stamps" and press "Add stamp"; the stamp that fills the card issues the reward and starts a new card ("1 card filled"); a reward can be redeemed only when the guest is verified (staff see "The guest must confirm their WhatsApp number in Mooko before using a reward."), then "Redeem" → "Confirm" → toast "Redeemed: <reward>. Hand it over." (browser, local owner scan). Staff-side blocks: paused, other branch, cooldown, daily cap, code already used, closed.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 844px | none | none | [default-320.webp](../screenshots/member/me-card-slug/default-320.webp) |
| 390px | 844px | none | none | [default-390.webp](../screenshots/member/me-card-slug/default-390.webp) |
| 768px | 1024px | none | none | [default-768.webp](../screenshots/member/me-card-slug/default-768.webp) |
| 1440px | 900px | none | none | [default-1440.webp](../screenshots/member/me-card-slug/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/76 | header @0/76 |
| main @76/512 | main @76/386 |

Header controls by width:

| Width | Items in order (w×h px) |
|---|---|
| 320px | My profile → /me (72×44) |
| 390px | My profile → /me (72×44) |
| 768px | My profile → /me (68×44) |
| 1440px | My profile → /me (68×44) |

## 4. Style

| Element | Sample | Font size/line-height weight | Colour | Background | Border | Radius | Padding | Shadow | Size at 390 |
|---|---|---|---|---|---|---|---|---|---|
| body | My profile Caffé Praha Caffé Praha loyal | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×844 |
| main | Caffé Praha Caffé Praha loyalty card Aft | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 8px 20px 40px | none | 390×512 |
| h1 | After 8 visits: Free cappuccino | Plus Jakarta Sans 24px/32px 700 ls -0.6px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 300×64 |
| bodyText | Caffé Praha loyalty card | Inter 15px/22px 400 (1440: 14px/20px) | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 300×22 |
| mutedText | Caffé Praha loyalty card | Inter 15px/22px 400 (1440: 14px/20px) | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 300×22 |
| primaryButton | Get my card | Inter 16px/24px 600 (1440: 14px/20px) | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 12px | 8px 16px | none | 300×48 |
| textLink | How we use your data | Inter 15px/22px 500 (1440: 14px/20px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 159×19 |
| headerBar | My profile | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 16px 20px | none | 390×76 |

Icons (lucide, rendered size, count at 390): chevron-left 16px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo.svg | 512x146 | 77x22 | "Mooko" | lazy |

Motion at 390 (computed after load): no running CSS animations. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (3). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- My profile

**main**

- Caffé Praha
- Caffé Praha loyalty card
- After 8 visits: Free cappuccino
- Free. Getting the card creates a Mooko profile on this browser (one cookie, no ads, no tracking). You can delete it at any time. How we use your data
- Get my card

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- The card is saved to your Mooko profile on this browser.
- of
- stamps
- At the counter
- Show this to staff after you order. They add your stamp. The code changes every few minutes.
- Or tell staff this code
- <code>
- Offers by email
- To get offers from
- by email,
- add your email address
- to your profile.
- <code>
- card
- filled
- Your rewards
- Free cappuccino
- Use by
- 18 January
- To use a reward, first
- confirm your WhatsApp number
- <code>
- <code>
- Show the code below at the counter to use a reward.
- <code>
- <code>
- Bc Cafe
- Loyalty card
- has paused its stamp card. You keep your stamps and rewards.
- <code>
- <code>
- Error 404
- Page not found
- This link doesn't go anywhere. It may have been mistyped, or the page has moved.
- Go to
- Owner dashboard
- <code>
- <code>
- No loyalty card right now
- isn't running a stamp card at the moment.
- See your other cards

**aria-labels**: `div: 0 of 8 stamps`, `section: Notifications alt+T`

**Alt texts**: "Mooko"

**Placeholders**: none

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| My profile | link | header | always | → `/me` | 72×44 | 68×44 |
| Caffé Praha | link | main | always | navigates to `/b/cafe-praha` | 120×44 | 115×44 |
| How we use your data | link | main | always | → `/privacy#customer-profiles` | 159×19 | 148×17 |
| Get my card | button | main | always | `joinLoyaltyAction`: creates the profile (and cookie) if needed, then RPC `loyalty_join`; toast "You're in. Show your card at the counter to collect stamps." | 300×48 | 526×48 |

Role required: none (anonymous). Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

not applicable (single buttons only)

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /me/card/cafe-praha | After 8 visits: Free cappuccino | [default-320.webp](../screenshots/member/me-card-slug/default-320.webp), [default-390.webp](../screenshots/member/me-card-slug/default-390.webp), [default-768.webp](../screenshots/member/me-card-slug/default-768.webp), [default-1440.webp](../screenshots/member/me-card-slug/default-1440.webp) |
| join-with-profile | 390, 1440 | 200 /me/card/cafe-praha | After 8 visits: Free cappuccino | [join-with-profile-390.webp](../screenshots/member/me-card-slug/join-with-profile-390.webp), [join-with-profile-1440.webp](../screenshots/member/me-card-slug/join-with-profile-1440.webp) |
| zero-stamps | 390, 1440 | 200 /me/card/cafe-praha | After 8 visits: Free cappuccino | [zero-stamps-390.webp](../screenshots/member/me-card-slug/zero-stamps-390.webp), [zero-stamps-1440.webp](../screenshots/member/me-card-slug/zero-stamps-1440.webp) |
| reward-ready | 390, 1440 | 200 /me/card/cafe-praha | After 8 visits: Free cappuccino | [reward-ready-390.webp](../screenshots/member/me-card-slug/reward-ready-390.webp), [reward-ready-1440.webp](../screenshots/member/me-card-slug/reward-ready-1440.webp) |
| reward-ready-verified | 390, 1440 | 200 /me/card/cafe-praha | After 8 visits: Free cappuccino | [reward-ready-verified-390.webp](../screenshots/member/me-card-slug/reward-ready-verified-390.webp), [reward-ready-verified-1440.webp](../screenshots/member/me-card-slug/reward-ready-verified-1440.webp) |
| paused-card | 390, 1440 | 200 /me/card/bc-cafe-1797451831912 | Loyalty card | [paused-card-390.webp](../screenshots/member/me-card-slug/paused-card-390.webp), [paused-card-1440.webp](../screenshots/member/me-card-slug/paused-card-1440.webp) |
| unknown-cafe | 390, 1440 | 200 /me/card/no-such-cafe | Page not found | [unknown-cafe-390.webp](../screenshots/member/me-card-slug/unknown-cafe-390.webp), [unknown-cafe-1440.webp](../screenshots/member/me-card-slug/unknown-cafe-1440.webp) |
| flags-off | 390, 1440 | 404 /me/card/cafe-praha | Page not found | [flags-off-390.webp](../screenshots/member/me-card-slug/flags-off-390.webp), [flags-off-1440.webp](../screenshots/member/me-card-slug/flags-off-1440.webp) |
| redeemed | 390, 1440 | 200 /me/card/cafe-praha | After 8 visits: Free cappuccino | [redeemed-390.webp](../screenshots/member/me-card-slug/redeemed-390.webp), [redeemed-1440.webp](../screenshots/member/me-card-slug/redeemed-1440.webp) |
| no-offer | 390, 1440 | 200 /me/card/bc-cafe-1797451831912 | No loyalty card right now | [no-offer-390.webp](../screenshots/member/me-card-slug/no-offer-390.webp), [no-offer-1440.webp](../screenshots/member/me-card-slug/no-offer-1440.webp) |

| State | What shows | Source |
|---|---|---|
| no card, anonymous | join card with the cookie note (default) | browser |
| no card, has a profile | join card, "The card is saved to your Mooko profile on this browser." (state join-with-profile) | browser |
| one card, 0 stamps | state zero-stamps | browser |
| reward ready, not verified | "2 of 8 stamps · 1 card filled", "Your rewards", "Use by 18 January", link to confirm WhatsApp (state reward-ready) | browser |
| reward ready, verified | "Show the code below at the counter to use a reward." (state reward-ready-verified) | browser |
| redeemed | "0 of 8 stamps · 1 card filled", no rewards section (state redeemed) | browser |
| paused by the café, member | h1 "Loyalty card", no stamp circles, "<café> has paused its stamp card. You keep your stamps and rewards."; the counter code still shows (state paused-card) | browser |
| no stamp card (paused or none), no card | "No loyalty card right now" / "<café> isn't running a stamp card at the moment." / "See your other cards" (state no-offer) | browser |
| code error | "Couldn't load your code. Check your connection." or "Open your card again." with "Try again" | code `live-code.tsx:21-30` |
| unknown or inactive café | generic "Page not found" content, HTTP 200 (state unknown-cafe) | browser |
| loading | two grey blocks (`CardSkeleton`); code area shows a spinner "Loading your code" | code |
| offline | not cached (private prefix); the code cannot refresh | code |
| flag off | 404 (state flags-off) | browser |

## 9. Data in

`getPublicRestaurant(slug)`; `getCurrentCustomer()`; `getCardView(customer.id, r.id)` → RPC `loyalty_card_view` (offer, card stamps and completed count, available rewards, verified); without a card `getCachedOffer(r.id)` (`"use cache"`, revalidate 300 s, so a paused or changed offer can show for up to 5 minutes to guests without a card); push device and consent lookups.

## 10. Data out and side effects

Join: `loyalty_join`. Counter code: `counterCodeAction` → RPC `loyalty_issue_counter_code` (stores the code's hash, 5-minute expiry; one row per page load and refresh). Visit: `identity_record_visit` (analytics on). No other writes from the guest side.

## 11. Roles

Only the cookie holder sees their card. Staff and owners see the card through the counter scan (Step 7, owner Loyalty scan).

## 12. Accessibility

Heading order (390): h1 "After 8 visits: Free cappuccino".

Landmarks: header, main.

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | My profile | outline 1px #111111 @0.5 |
| 2 | a | Caffé Praha | outline 1px #111111 @0.5 |
| 3 | a | How we use your data | outline 1px #111111 @0.5 |
| 4 | button | Get my card | shadow #111111 @0.5 0px 0px 0px 3px, |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 500 | My profile | 2 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | Caffé Praha loyalty card | 2 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 24px / 700 | After 8 visits: Free cappuccino | 1 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 15px / 500 | How we use your data | 1 |
| 18.88 | yes | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | 16px / 600 | Get my card | 1 |

Controls under 44px in either dimension at 390: "How we use your data" 159×19 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 116 ms on p "Free. Getting the card creates a Mooko profile on this brows"; 1440px 212 ms on p "Free. Getting the card creates a Mooko profile on this brows".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 0sr43olfo6l6t.js 35, 0htpvy5y2d1kq.js 17, 2ljnh9juvzgid.js 17, 3l7xyu20gtf0k.js 13, 0-bv3-i-cdmfk.js 12.

## 14. Tests

`tests/unit/loyalty.test.ts`, `supabase/tests/loyalty_smoke.sql`, `supabase/tests/analytics_smoke.sql` (card visits), `tests/unit/notification-engine.test.ts`. No e2e test opens `/me/card/<slug>`.

## 15. Known issues and open questions

- Unknown cafés return the generic not-found content with HTTP 200.
- A paused card still shows and refreshes the counter code, although staff cannot add a stamp (they see "The loyalty card is paused, so no stamps can be added.").
- Every page load and every 4.5 minutes issues a new counter-code row, even when the guest never reaches the counter.
- Redeemed rewards disappear without a history line; the guest sees only the "card(s) filled" count.
- Push opt-in was not rendered: no web push keys locally.
