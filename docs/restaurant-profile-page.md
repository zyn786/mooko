# Restaurant profile page (`/b/[slug]`)

The public page a guest lands on after scanning a restaurant's QR code or tapping its NFC tag.
Server-rendered, no login, mobile-first (designed at 390px, checked down to 320px). From 640px
it shows as a centred card (`max-w-xl`, rounded border).

Route: `src/app/b/[slug]/page.tsx` · menu: `src/app/b/[slug]/menu/page.tsx` ·
not found: `src/app/b/[slug]/not-found.tsx` · Mooko's own demo: `src/app/b/mooko/page.tsx`.

## Data

`requirePublicRestaurant(slug)` (`src/features/public-page/queries.ts`) loads the restaurant
(slug is lower-cased; unknown, inactive or unpublished → not-found). Fields used:

| Field | Source column | Used for |
|---|---|---|
| `name`, `description`, `category`, `city` | `restaurants`, `business_categories` | Hero card, meta line, SEO |
| `logoUrl`, `coverUrl` | `logo_url`, `cover_url` (Cloudinary) | Logo badge, hero image, Open Graph image |
| `timezone` | `timezone` (default `Asia/Karachi`, validated by trigger) | Open status, welcome block |
| `hours` | `opening_hours` jsonb, parsed by `parseOpeningHours` | Open status, hours accordion, welcome block |
| `sections` | `section_visibility` | Owner toggles per section (menu, wifi, feedback, reviews, contact, hours, socials, branches) |
| `rating` | guest feedback aggregate | Rating badge / meta line, review tile hint |
| `branches`, `socials` | `restaurant_branches`, `restaurant_social_links` | Branches accordion, socials row |
| `phone`, `email`, `website`, `address`, `googleMapsUrl`, `googleReviewUrl`, `hasWifi`, `wifiName` | `restaurants` | Quick-action tiles |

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

1. **Scan intro** (first visit in a tab only; see below).
2. **Compact title bar** (`CompactTitleBar`): slides in once the hero scrolls away; name and a
   menu shortcut.
3. **Hero card** (`<header id="profile-header">`)
   - Cover photo (Cloudinary `srcset`, `fetchPriority="high"`), or a branded lime/black gradient.
   - Share button (top right, Web Share with copy fallback).
   - Logo badge overlapping the cover (logo or initials on lime).
   - Phones: open-status pill beside the logo. From 640px: rating badge + open badge.
   - Name (`h1`), meta line ("★ 4.7 (12) · Café · Lahore"), description.
4. **Welcome block** (`TimeWelcome`, see below).
5. **View menu** button (lime, full width): category hint and up to 3 dish thumbnails. Swiping
   left also opens the menu (`SwipeNav`).
6. **Quick actions** (2-up grid; an odd last tile spans both columns), each only when enabled
   and filled in:
   - Wi-Fi (`WifiButton`): network name and password reveal / copy.
   - Feedback (`FeedbackSheet`): rating + comment sheet; high ratings are offered the Google review link.
   - Google review (`ActionLinkTile`).
   - Directions & contact (`DirectionsSheet`): address, maps, phone, email, website, today's hours.
7. **Opening hours** accordion (native `<details>`): today's hours as summary, full week inside.
8. **Our branches** accordion: other locations with address and phone.
9. **Socials**: black circles with lime icons, 3 columns below 360px, 4 above.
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

## Welcome block (`src/components/time-welcome.tsx`)

Client-only (time dependent); reserves its height so nothing moves when it fills in.

- Uses the **restaurant's** time zone, not the guest's phone clock; refreshes every 60s.
- Greeting by local hour: 5–11 "Good morning", 11–16 "Good afternoon", 16–22 "Good evening",
  22–5 "Late night", each with a short line ("Dinner time", "Still hungry?" …).
- Status pill (only when hours are set):
  - Open: lime dot, "Open now · Open until 11 PM".
  - Closing within 45 min: amber dot, "Open now · Closes in 38 min".
  - Closed: red dot, "Closed · Opens today at 6 PM" / "Opens tomorrow at 8 AM" / "Opens Mon at 9 AM".
- Black chips (only when there is a menu) link to `/b/[slug]/menu#menu-<category id>`, picked by
  category name for the time of day (breakfast/coffee in the morning, mains/grill at dinner …);
  falls back to the first 3 categories.
- Fades in after the intro on a first visit (2s CSS delay), instantly on repeat visits.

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
