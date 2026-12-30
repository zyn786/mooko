# Restaurant profile page (`/b/[slug]`)

The public page a guest lands on after scanning a restaurant's QR code or tapping its NFC tag.
Server-rendered, no login, mobile-first (checked down to 320px). From 1024px it has two columns.
Layout and components: `docs/DESIGN_SYSTEM.md` 7.3 and 9.2 (rebuilt 2026-12-31; where this page differs, those win).

Route: `src/app/b/[slug]/page.tsx` · menu: `src/app/b/[slug]/menu/page.tsx` ·
not found: `src/app/b/[slug]/not-found.tsx` · Mooko's own demo: `src/app/b/mooko/page.tsx`.

## Data

`requirePublicRestaurant(slug)` (`src/features/public-page/queries.ts`) loads the restaurant
(slug is lower-cased; unknown, inactive or unpublished → not-found). Fields used:

| Field | Source column | Used for |
|---|---|---|
| `name`, `description`, `category`, `city` | `restaurants`, `business_categories` | Identity card, meta line, SEO |
| `logoUrl`, `coverUrl` | `logo_url`, `cover_url` (Cloudinary) | Logo badge, hero image, Open Graph image |
| `timezone` | `timezone` (default `Asia/Karachi`, validated by trigger) | Open status, menu card greeting |
| `hours` | `opening_hours` jsonb, parsed by `parseOpeningHours` | Open status pill, hours accordion |
| `sections` | `section_visibility` | Owner toggles per section (menu, wifi, feedback, reviews, contact, hours, socials, branches) |
| `rating` | guest feedback aggregate | Rating badge / meta line, review tile hint |
| `branches`, `socials` | `restaurant_branches`, `restaurant_social_links` | Branches accordion, socials row |
| `phone`, `email`, `website`, `address`, `googleMapsUrl`, `googleReviewUrl`, `hasWifi`, `wifiName` | `restaurants` | Quick actions, Contact accordion |

The menu comes from `getPublicMenu(restaurantId)` only when the menu section is on.

### Opening hours format

```ts
// src/features/public-page/hours-core.ts
type OpeningHours = { mon?: [string, string][]; tue?: …; …; sun?: … }
```

- Keys `mon`…`sun`; each day is a list of `["HH:mm", "HH:mm"]` shifts (lunch + dinner = two).
- Missing day = not set; `[]` = closed; close earlier than open = closes after midnight.
- Edited on the dashboard profile page; saved through `src/features/public-page/actions.ts`
  (Zod schema in `hours.ts`).
- Shown only if the hours section is on and at least one day is set (`hasAnyHours`).

## Layout, top to bottom

Page background: `bg-surface` (#F6F6F2). No drop shadows below the hero; cards use borders.

1. **Scan intro** (first visit in a tab only; see below).
2. **Compact title bar** (`CompactTitleBar`): slides in once the hero scrolls away; name and a
   menu shortcut.
3. **Identity card** (`<header id="profile-header">`, dark)
   - Cover photo (Cloudinary `srcset`, `fetchPriority="high"`), or a branded lime/black gradient.
     The photo fades out through a CSS mask into the card's #111, so cover and card have no seam.
   - Top row over a dark top scrim: open-status pill (`CoverStatusPill`, 28px, blurred black) and
     the round 44px Share button (Web Share with copy fallback).
   - 64px logo overlapping the cover (logo or initials on lime), name (`h1`, 2 lines max), meta
     line ("★ 4.7 (12) · Café · Lahore"), description (4 lines max).
   - Socials row: equal 44px icon buttons on one line, WhatsApp first; scrolls sideways only when
     there are more than fit. Phone/email/website are not here (see Contact).
4. **Menu card** (`MenuHero`, `src/components/menu-hero.tsx`): lime card, the whole card links to
   the menu. Greeting for the restaurant's local time, "Explore the menu", a real count line
   ("106 dishes · 17 categories"), up to 3 dish thumbnails + "+N" chip (hidden below 420px).
   A sheen sweeps once (not with reduced motion). Swiping left also opens the menu (`SwipeNav`).
5. **Quick actions** dock: 4 slots in this order, each only when enabled and filled in; black
   icon tile, lime on hover; label plus a hint line.
   - Wi-Fi (`WifiButton`): hint = network name; sheet with password reveal / copy.
   - Map (`DirectionsSheet`): hint = city; sheet with address (copy), Open in Maps, today's hours.
   - Feedback (`FeedbackSheet`): hint "Private"; rating + comment sheet; high ratings are offered
     the Google review link.
   - Reviews (`ActionLinkTile`): Google review link; hint = rating or "Google".
6. **Featured menu**: up to 6 items the owner marked featured (`is_featured`, limit enforced by
   the `enforce_featured_limit` trigger and the save action), same card as the menu page's
   Featured carousel; optional label Signature / Chef's pick / Popular (`featured_badge`).
   Cards and "See all" link to the menu.
7. **Opening hours** accordion (native `<details>`): today's hours as summary, full week inside.
8. **Contact** accordion: phone, email, website cards (`ContactList`; one per row on phones,
   2-up from 640px). Only when the contact section is on and at least one is set.
9. **Our branches** accordion: other locations with address and phone.
10. **Footer**: "Powered by Mooko".

While the restaurant loads, `ProfileSkeleton` is shown (Suspense fallback).

## Scan intro (`src/components/scan-intro.tsx`)

`<ScanIntroGate />` is the first child of `<main>`; `<ScanIntro name={r.name} />` renders inside
the article (fixed overlay). Styles: `.scan-intro` / `.si-*` in `src/app/globals.css`.

- Sequence: black screen, "Welcome to" fades in, the name rises letter by letter, a lime line
  draws under it, a lime progress bar fills along the bottom, then an iris with a lime rim opens
  to reveal the page.
- Plays at least 2.2s and leaves only when the page is ready (load event, fonts, images in the
  first 1.5 viewports decoded); hard cap 6s; CSS failsafe hides it after 7s if JS never runs.
- Tap anywhere skips it. Plays once per tab session (`sessionStorage["mooko-intro"]`); the gate
  script sets `<html data-intro="seen">` before paint on repeat visits. `<html>` has
  `suppressHydrationWarning` for that attribute.
- Reduced motion: never shown (CSS hides it; JS treats it as seen, so the scroll lock is never set).
- Scroll is locked only while it is visible. The overlay is `aria-hidden`; the page is
  server-rendered underneath, so SEO and screen readers are unaffected.
- Only on this page: not on the menu, dashboard or any other route. Going to the menu and back
  in the same tab does not replay it.

## SEO and sharing

`generateMetadata`: title = restaurant name, description = first 160 characters of the
description (or "Name in City — menu, Wi-Fi and more on Mooko."), canonical `/b/[slug]`,
Open Graph image = cover cropped to 1200×630 (default Mooko image when there is no cover).
Inactive restaurants get `robots: noindex`.

## Tracking

`<Tracker view="profile_view" />` records a page view; links carry `data-track`
(`review_click`, `contact_click`, `social_click`, …) for the engagement analytics.

## Security headers

`/b/*` uses the guest header set in `next.config.ts`: same CSP as the rest of the app but
`frame-ancestors 'self'` and `X-Frame-Options: SAMEORIGIN`, so the dashboard's live preview can
frame it. The service worker never caches `/dashboard`, `/api`, `/auth` etc.; guest pages may be
cached.

## Not in V1

No ordering, payments, reservations, loyalty, rewards or customer accounts on this page.
