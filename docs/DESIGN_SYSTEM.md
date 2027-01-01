# Mooko — Design Language, Layouts & UI/UX Reference

> One document for everything UI/UX in Mooko V1: principles, tokens, typography, motion,
> components, page layouts, interaction patterns, states, accessibility, responsive and PWA
> rules. Written from the code on `production-readiness` (2026-12-06).
>
> **Sources of truth, in order:** `docs/DESIGN_BASE.md` (owner's **base design**, decision
> 2026-12-06) → the code (`src/app/globals.css`, `src/components/**`) → `docs/UI_UX_SPEC.md`
> → `docs/UI_REFINEMENT.md` (phone refinement brief, phases 1–5 implemented) → this
> document (describes and explains all of them). Updated after refinement phases 1–5 and the
> base-design alignment (2026-12-06).
> Product scope: `MOOKO_V1_MASTER_SPEC.md`. Loyalty, rewards, wallet, terminal, customer
> accounts are **V2** — never design or show them in V1.

---

## Contents

1. [Principles](#1-principles)
2. [Brand & colour](#2-brand--colour)
3. [Typography](#3-typography)
4. [Shape, elevation, spacing](#4-shape-elevation-spacing)
5. [Iconography & imagery](#5-iconography--imagery)
6. [Motion](#6-motion)
7. [Components](#7-components)
8. [Layouts — app shells](#8-layouts--app-shells)
9. [Layouts — page by page](#9-layouts--page-by-page)
10. [Interaction patterns](#10-interaction-patterns)
11. [States](#11-states)
12. [Forms](#12-forms)
13. [Content & voice](#13-content--voice)
14. [Accessibility](#14-accessibility)
15. [Responsive & device rules](#15-responsive--device-rules)
16. [PWA](#16-pwa)
17. [Print](#17-print)
18. [Hard rules checklist](#18-hard-rules-checklist)
19. [Known gaps & discrepancies](#19-known-gaps--discrepancies)
20. [File map](#20-file-map)

---

## 1. Principles

**Tagline:** *One tap. Everything connected.*

| Principle | What it means in practice |
|---|---|
| **Guest first** | The public restaurant page (`/b/[slug]`) is the most important screen. It must load fast on a cheap Android phone on 4G, work without login, without an app, before JS hydrates. |
| **Restaurant brand dominates, Mooko is quiet** | On guest pages the restaurant's cover, logo and name lead. Mooko appears only as "Powered by Mooko" in the footer. |
| **Simple over complete** | Owners are busy restaurant people, not SaaS power users. 4 daily sections (Home, Menu, QR & NFC, Feedback); everything else lives under Settings. |
| **Lime is a highlighter, not a paint** | Black/white/off-white carry the UI. Lime marks the one primary action, the active state, and brand moments. Never whole screens of lime (except the marketing CTA band). |
| **iOS-native feel on the web** | Bottom sheets, page-sheet dialogs, bottom tab bar, press-dim feedback, safe areas, 44px targets. |
| **High-contrast minimalism** | Solid surfaces and 1px hairlines instead of shadows; no frosted glass, no decorative gradients on app screens (base design). |
| **Honest UI** | No mock data, no fake success toasts, no dead buttons, no invented metrics. Success shows only after the server confirms. Empty is shown as empty. |
| **Calm motion** | Things arrive once and rest. No idle loops on app screens. Reduced motion and reduced transparency are always respected. |
| **Light only** | V1 has no dark mode (`color-scheme: light`). Dark surfaces are used deliberately (Super Admin sidebar, dashboard hero strip, social circles). |

---

## 2. Brand & colour

Tokens live in `src/app/globals.css` (`:root` + `@theme inline`). Use Tailwind token classes
(`bg-background`, `text-muted-foreground`, `bg-brand-lime`…) — **never hard-code hex in
components** except the documented one-offs below.

### 2.1 Core palette

| Token | Hex | Tailwind | Use |
|---|---|---|---|
| Brand black | `#111111` | `bg-brand-black`, `bg-primary` | Primary buttons, icon circles, tab badges, admin sidebar, dashboard hero, focus ring |
| Brand lime | `#C7F36B` | `bg-brand-lime`, `bg-accent` | Key CTA (View menu, Copy password, Next step), active tab pill, active category chip, "Live" badge, ADMIN tag |
| Reward gold | `#FFC24B` | `bg-reward`, `text-reward` | Only the gift at the end of a stamp card, on black (owner, 2027-01-01) |
| Lime strong | `#B4E34F` | `bg-brand-lime-strong` | Hover on lime buttons; progress bar fill |
| White | `#FFFFFF` | `bg-white`, `bg-card`, `bg-surface` | Cards, sheets, inputs (`surface-card`) |
| Background | `#F7F7F5` | `bg-background` | Page canvas (`surface`) |
| Soft / muted bg | `#F0F0ED` | `bg-muted`, `bg-secondary`, `bg-surface-soft` | Icon wells, skeletons, input wells, segmented-control track |
| Accent tint | `#FAFFE5` | `bg-accent-tint` | Soft lime surfaces |
| Border | `#E7E7E3` | `border`, `border-border` | Hairlines, dividers, card edges (`outline-variant`) |
| Input outline | `#D4D4CE` | `border-input` | Form controls (`outline`) |
| Foreground | `#111111` | `text-foreground` | Body text and headings |
| Muted text | `#6B6B6B` | `text-muted-foreground` | Secondary text, hints, labels (5.0:1 on background, AA) |
| Error | `#DC2626` / container `#FEE2E2` | `text-destructive`, `bg-destructive-container` | Errors, delete |
| Success | `#15803D` / container `#DCFCE7` | `text-success`, `bg-success-container` | Open status, done ticks, "copied" notes |
| Warning | `#B45309` / container `#FEF3C7` | `text-warning`, `bg-warning-container` | Warnings |

Values follow `docs/DESIGN_BASE.md`. Red, amber and green are for feedback only, never decoration.

### 2.2 Chart palette

`--chart-1 #111111` · `--chart-2 #9FD13F` · `--chart-3 #777C73` · `--chart-4 #C7F36B` ·
`--chart-5 #B9BDB4`. Black first, lime family second, greys for comparison series. Lime
alone on white is low-contrast — never rely on it as the only series colour for thin lines;
use it for fills/bars and pair with black.

### 2.3 Functional one-offs (allowed)

| Where | Colour | Why |
|---|---|---|
| Star ratings | `fill-amber-400 stroke-amber-500` | Universal "star" recognition |
| "Paused"/warn status | `bg-amber-300` | Warning on black hero |
| Danger banners | `bg-red-50 text-red-950 ring-red-200` | Soft alert surface; body `text-red-900/80` |
| Print warnings | `border-amber-300 bg-amber-50 text-amber-900` | Screen-only notice |
| Placeholder cover | radial lime + `#9FD13F` over `#3A3D36 → #111` gradient | Branded cover when a restaurant has no photo |

### 2.4 Colour rules

- **On lime, text is always brand black** (`text-brand-black`, secondary `text-brand-black/70–75`). Grey on lime fails contrast (~4:1) — `Section onLime` handles this.
- **On black, text is white**; secondary `text-white/60–80`; accents lime.
- **Borders, not shadows:** cards and tiles are `border bg-white` (1px `#E7E7E3`). Shadows only on floating overlays (sheets, dialogs, logo over the cover).
- **No frosted glass:** sticky headers, the tab bar and sticky action bars are solid (`bg-background` or `bg-white`) with a `border-border` hairline. No `backdrop-blur` anywhere.
- Never lime text on white, never white text on lime.
- Never use opacity to dim *text* that must stay readable (see `reveal`, §6).

---

## 3. Typography

Fonts load via `next/font` in `src/app/layout.tsx`:

| Role | Font | Weights | Token |
|---|---|---|---|
| Headings, numbers in stat tiles, card/tile labels | **Plus Jakarta Sans** | 600, 700, 800 | `font-heading` (auto on `h1–h4`) |
| Body, UI, forms | **Inter** | variable | `font-sans` (default) |
| Wi-Fi network / password, codes | **JetBrains Mono** | 500, 600 | `font-mono` |

All `h1–h4` get `font-heading tracking-tight` from the base layer.

### 3.1 Phone type scale (< 640px)

`globals.css` redefines two tokens below 640px, so every existing class reads larger on phones
without per-component changes: **`text-xs` = 13px / 18px** and **`text-sm` = 15px / 22px**.
Nothing on phones is smaller than 13px except count badges (12px). From 640px the stock
Tailwind sizes return (12px / 14px), matching the base design's desktop body and labels.

| Use | Phone | ≥ 640 / 1024 |
|---|---|---|
| Page title (`PAGE_TITLE`: dashboard, auth, admin) | 32px, 800, leading 1.1, tracking −0.03em | `lg:text-3xl` bold, tight |
| Guest restaurant name | 28px extrabold, −0.025em | `sm:text-3xl` |
| Section title (guest menu) | 20px | `sm:text-base` |
| Card title (`CardTitle`, renders `h2`) | 17px semibold | `sm:text-base` |
| List row / item name / accordion title | 17px / 16px semibold | `sm:text-base` / `sm:text-sm` |
| Body (guest) | 16px; descriptions 15px `leading-relaxed` | — |
| Secondary | `text-sm` (15px) muted | 14px |
| Meta / hints / labels | `text-xs` (13px) muted | 12px |
| Eyebrow / group label | 13px semibold, **sentence case** | `lg:` 12–14px uppercase `tracking-wide` |
| Tab bar label | `text-[min(0.75rem,15px)]` semibold (12px) | — |
| Count badges | 12px bold, `h-5` | — |
| Stat values | `font-heading text-2xl font-extrabold tabular-nums` | — |
| Marketing hero H1 | `text-5xl sm:text-7xl font-extrabold leading-[1.02]`, −0.035em | — |

The base design's named styles (display-lg 40/46, headline-md 24/30, title-md 16/22,
body-md 14/21, label-md 12/16, mono-md 14/20…) map to the desktop column; phones keep the
larger scale above for legibility and 44px+ targets.

**Rules**
- Size-specific tracking: bigger heading → tighter tracking (Apple-design rule). Body is never negatively tracked.
- `text-balance` on headings, `text-pretty` on intro paragraphs.
- `tabular-nums` on every count, price, stat and badge number.
- Inputs are **≥16px on mobile** (`font-size: max(16px, 1em)` in base) so iOS doesn't zoom.
- Truncate with `truncate` / `line-clamp-2`; long names and URLs use `break-words` / `break-all`, never overflow.

---

## 4. Shape, elevation, spacing

### 4.1 Radius

Scale (base design, 10–16px geometry), defined in `@theme`:
`sm` 6px · `md` 8px · `lg` 10px (`--radius`) · **`xl` 12px** · **`2xl` 16px** · **`3xl` 24px** · `full`.

| Element | Radius |
|---|---|
| Buttons, inputs, selects, textareas, segmented track | `rounded-xl` (12px); segments `rounded-lg` (10px) |
| Chips, badges, pills, status pill, round icon buttons | `rounded-full` |
| Cards, tiles, accordions, grouped lists, menu cards, empty states | `rounded-2xl` (16px) |
| Guest hero card, dashboard hero strip, bottom sheets, phone dialogs | `rounded-3xl` / `rounded-t-3xl` (24px) |
| Menu row thumbnails | `rounded-xl` |
| Icon wells | `rounded-full` (guest tiles, socials) or `rounded-xl` (settings list, Wi-Fi rows) |

Marketing illustrations keep their own larger radii (mockups, not UI).

Nested radius: inner radius ≈ outer radius − padding. Don't put `rounded-2xl` inside `rounded-2xl` with 4px padding.

### 4.2 Elevation

Flat, by tonal contrast and 1px borders (base design). Two levels:

| Level | Recipe | Use |
|---|---|---|
| 0 — surface | `border bg-white` on `bg-background` | `Card`, tiles, accordions, lists, menu cards, inputs, sticky bars (hairline on one side) |
| 1 — floating | crisp shadow + 1px border: `shadow-2xl` (sheets), `shadow-lg` (dialogs), `shadow-[0_6px_18px_…]` (logo over cover) | Overlays only |

No `backdrop-blur`, no multi-layer card shadows, no drop shadow on the live-preview phone.

### 4.3 Spacing

Tailwind 4px grid. Common rhythm:

- Inside cards: `--card-gap` 20px (24px ≥ sm), `--card-px` 16px (24px ≥ sm).
- Between stacked dashboard blocks: `space-y-6`; grid gaps `gap-3`/`gap-4`.
- Guest page stack: `space-y-4`, info list `space-y-2.5`.
- Page header bottom margin: `mb-6 sm:mb-8`.
- Marketing sections: `py-16 sm:py-24`, content `mt-10` after header.
- Horizontal page padding: **always** `safe-px` (20px page margin or the safe-area inset, whichever is larger); dashboards add `lg:px-8`.

### 4.4 Content widths

| Surface | Max width |
|---|---|
| Guest profile & menu | `max-w-xl` (576px), framed card from `sm` |
| Auth screens | `max-w-sm` |
| Settings hub | `max-w-2xl` |
| Marketing content | `max-w-6xl`; intros `max-w-3xl`; paragraphs `max-w-xl/2xl` |
| Dashboard main | `max-w-[84rem]` |
| Super Admin main | `max-w-6xl` |
| Tab bar | `max-w-[512px]` centred |
| Bottom sheets | `max-w-lg` centred |

---

## 5. Iconography & imagery

- **Icons:** `lucide-react` only. Default 16px inside buttons (`size-4`), 20px for nav/tiles (`size-5`), 18px in guest tile circles. Always `aria-hidden` when next to a text label; icon-only buttons need `aria-label` or `sr-only` text.
- **Icon containers:**
  - Guest quick actions: black circle, white glyph (`size-10 rounded-full bg-brand-black text-white`).
  - Socials: black circle, lime glyph → turns lime/black on hover (`size-12`).
  - Settings rows: lime square, black glyph (`size-10 rounded-xl bg-brand-lime`).
  - Empty states: muted circle (`size-12 rounded-full bg-muted`).
- **Logo:** `components/brand/logo.tsx` — SVG wordmark, height `1em` so it scales with text. `inverted` for dark surfaces (invert + hue-rotate keeps the lime).
- **Photos:** Cloudinary, sized server-side via `cldUrl` / `cldSrcSet`; always explicit `width/height` or aspect box to avoid layout shift. Menu cards `aspect-[4/3]`; featured `h-40`; cover `h-48 sm:h-56`. Above-the-fold images `fetchPriority="high"` / `loading="eager"`, others lazy.
- **Sold-out photos:** `grayscale` (+ `opacity-60` in grid cards) plus a black "Sold out" pill — never colour alone.
- **No photo:** muted tile with a faint `UtensilsIcon`; no-logo → initials on lime (first letters of the first two words, `src/lib/initials.ts`, the same on every screen); no-cover → branded gradient.
- **Decorative patterns:** `bg-dots` / `bg-dots-white` (marketing only).

---

## 6. Motion

All keyframes and utilities are in `globals.css`. Curves (base design): **`--ease-enter`
`cubic-bezier(0.2, 0, 0, 1)`** (surfaces arriving; `--ease-ios` is an alias kept for callers) and
**`--ease-exit` `cubic-bezier(0.3, 0, 1, 1)`** (surfaces leaving). State changes: 120ms ease-out.

| Utility | Effect | Duration | Use |
|---|---|---|---|
| `rise` | lift 14px + opacity 0.3→1 | 620ms, stagger `[--i:N]` × 70ms | Page headers, hero blocks, card groups on first paint |
| `pop` | scale 0.8→1.04→1 | 480ms, staggerable | Logos, success ticks, badges, social icons |
| `settle` | scale 1.08→1 | 1400ms | Cover photo on guest page |
| `push-in` | slide in from right | 460ms | In-app navigation only (`:root[data-navigated]`, set by `NavMarker`) |
| `reveal` | lift on scroll into view, **no fade** | scroll-driven | Below-fold sections, accordions (progressive enhancement) |
| `grow-line` | scaleY on scroll | scroll-driven | Marketing "how it works" connector |
| `draw` | SVG stroke draw | 520ms | Success check marks |
| `ripple` | expanding ring | 1400ms | Behind success icons |
| `float-slow`, `pulse-soft`, `signal` | ambient | 2.4–9s loops | **Marketing decoration only**; never on app screens |
| `pressable` | dim to 0.72 on `:active`, instant; 120ms ease-out back | — | Every tappable tile/button |
| Sheets & phone dialogs | slide from edge: enter 220ms `--ease-enter`, exit 150ms `--ease-exit` | — | `SheetContent`, `DialogContent` (< 640px) |
| Dialogs ≥ 640px | fade + zoom 95%: 220ms in / 150ms out | — | `DialogContent` |
| `<details>` | height auto animation | 320ms | Accordions (where `interpolate-size` is supported) |

**Rules**
- Entrance motion starts **partly visible** (opacity 0.3, not 0) so content paints on the first frame (LCP on slow phones).
- `reveal` never fades — off-screen muted text must keep full contrast.
- Press feedback **dims, never shrinks** — scaling big tiles made them look like they drifted under the finger (commit `38f4796`).
- No slow idle loops on app screens (vestibular trigger). Marketing mockup cards arrive once, then rest.
- `prefers-reduced-motion: reduce` → every utility above is `animation: none`; smooth scroll off; `<details>` transition off; carousel uses `behavior: "auto"`.
- `prefers-reduced-transparency`: nothing to do — there are no translucent/blurred surfaces (only dimming scrims).

---

## 7. Components

Base: shadcn/ui (Radix) in `src/components/ui`, customised. Product components in
`src/components/{dashboard,marketing,auth,pwa,brand}` and `src/features/<domain>/components`.

### 7.1 Buttons — `ui/button.tsx`

Every button includes `pressable relative hit-target` (dim on press + invisible 44×44 hit area).

| Variant | Look | Use |
|---|---|---|
| `default` | black bg, white text | Primary action in dashboard/admin/forms |
| `outline` | border, background | Secondary actions |
| `secondary` | muted bg | Tertiary in groups |
| `ghost` | text only, accent hover | Nav items, Done, sign out |
| `destructive` | red | Confirm delete |
| `link` | underlined text | Inline links |

All variants are `rounded-xl` (12px). Sizes live in `globals.css` (`@layer components`, keyed
on `data-slot`/`data-size`), so a caller's `h-*`/`size-*`/`text-*` utility still wins:

| Size | Phones & tablets (< 1024px) | Desktop (≥ 1024px) |
|---|---|---|
| `default` | 44px, 16px text | 36px, 14px |
| `sm`, `xs`, `icon-sm`, `icon-xs` | 40px, 15px | 32px / 24px |
| `lg` | 48px | 44px |
| `icon` / `icon-lg` | 44px / 44px | 36px / 40px |
| Inputs (`ui/input`), selects | 48px, 16px | 36px, 14px |

Primary actions in sheets and phone dialogs are full-width `h-12` (48px).

Closing a dialog, sheet or confirm box returns the focus to the control that opened it, also when it was opened from state or a dropdown menu (`useReturnFocus`, built into `DialogContent`, `SheetContent` and `AlertDialogContent`). Don't add focus code for this in a feature.

**Product button recipes (outside the variant set):**
- **Lime CTA (guest primary):** `h-[3.25rem] w-full rounded-xl bg-brand-lime text-brand-black ring-1 ring-black/10 ring-inset hover:bg-brand-lime-strong` — Copy password, Send feedback, item sheet Done.
- **Marketing pill:** `size="lg" h-12 rounded-full px-7 text-base` (+ `ArrowRightIcon`).
- **Banner pill:** `h-11 rounded-full bg-brand-black px-5 text-white` / lime variant on black.
- **Floating "Add item":** above the tab bar on < 1024px (menu editor).

One primary action per view. On guest pages the primary is lime; in the dashboard it's black, with lime reserved for "next step" nudges and active states.

### 7.2 Cards & surfaces

- **`Card`** (`ui/card.tsx`): `rounded-2xl border bg-card`; `CardTitle` renders a real `h2` (override with `as="h3"`), 17px on phones.
- **Soft card** (`SOFT_CARD` in dashboard home): same recipe for link tiles.
- **Inset grouped list** (settings hub, Wi-Fi rows; Branches and Team on phones): `divide-y overflow-hidden rounded-2xl border bg-white`, rows `min-h-14 px-4 py-3`, title 17px, subtitle 15px muted, trailing badge or `ChevronRightIcon`. Rows may touch (each is a full-size target).
- **Dark hero strip** (`HomeHero`): `rounded-3xl bg-brand-black text-white`, decorative lime glow; on desktop it holds the 4 "Last 7 days" stat tiles (`bg-white/[0.06] ring-white/10`); on phones the stats move to `HomeStats` (white 2×2 tiles) further down.
- **Segmented control** (`ui/segmented.tsx`: `SEGMENTED_TRACK`, `segmentClass`): track `rounded-xl bg-muted p-1`, selected segment white with a soft shadow, 15px semibold, 44px tall on touch screens / 40px from 1024px. For 2–4 exclusive options (analytics range, feedback status). Links use `aria-current`, buttons `aria-pressed`.
- **Banners** (`BannerShell`): `rounded-2xl p-5`, `role="alert"` for danger, `role="status"` for info, one pill CTA.

### 7.3 Guest-page components (`features/public-page/components`)

| Component | Description |
|---|---|
| `QuickActions` | One row of white tiles (40px grey icon, 12px label): Wi-Fi, Directions, Feedback, Review; one the café doesn't use is left out. Holds both sheets; `#wifi` and `#feedback` in the address open them. |
| `GuestSheet` | Wi-Fi and feedback: bottom sheet on phones, centred from 768px, `max-w-md`, 44px close button that stays in view. |
| `WifiSheet` | Black sheet with Mooko: network and password in large type, lime **Copy password**. Back from the phone's settings it asks **Did it connect?** Below: **Connect another phone** (QR, `wifi-qr.ts`) and **Not connecting?**, which can hand over to feedback. The password is fetched on open via `POST /api/wifi`, never in the HTML. |
| `FeedbackForm` | Sheet and `/feedback/[slug]`. First only the rating (five words on a slider, also tap or arrow keys); then topics (`FEEDBACK_TOPICS`, one set for 1 to 3 and one for 4 to 5), a note with a photo, and **Reply to me later** for name and number (optional). Rating, topics and note are kept in the tab as a draft; name and number never. |
| `OpenBadge`, `OpenNow`, `Greeting`, `WeekHours`, `HoursList` | Status, greeting and week in the restaurant's time zone (`hours-core.ts`), client-only. Badge dot: green open, amber closing within 30 minutes, red closed. |
| `MenuCard`, `MenuBar` | The lime "Explore the menu" link. Below 1024px the bar repeats it at the bottom once the card has scrolled off the top. |
| `FeaturedDishes` | Today's pick, "Guests love" and the guest's favourites (9.2). |
| `LoyaltyTeaser` | V2 loyalty: Mooko on the edge of the stamp card, saying what is left. The card looks as on its own page (`StampGrid`); a tap anywhere on it opens that page. |
| `Mascot` (`components/mascot`) | Mooko. `engine.ts` moves it (springs, then stops), writes only what changed and does nothing off screen. Its eyes follow the pointer anywhere on the page; it ducks when tapped and likes a stroke, but does not stretch (owner, 2026-12-31). Looks along when the page scrolls (on the menu it ducks), dozes after 45 quiet seconds (menu: 20). `MascotSays` puts a speech bubble beside it, its tail curving down to Mooko; `Marked` sets the reward on lime on a second line. One frame loop that never restarts; hover, press and typing nearby move it through springs (`[data-mascot-host]`). It always reaches at least 6px behind the edge it sits on, and progress under it is one painted box (`.mascot-bar`): separate layers left a light seam on scaled desktop screens. Decorative and `aria-hidden`; everything it shows is also in words. Reduced motion: poses only. Blinking now and then, and breathing while asleep, are the one exception to "no idle loops" (owner's design, 2026-12-31). |
| `ShareButton` | Web Share API, black/lime circle on the cover. |
| `SwipeNav` | Swipe left from profile → menu. |
| `Fold` (in page) | Native `<details>` row in one panel: icon, title, short text on the right, chevron. Works before hydration. |

### 7.4 Menu components (`features/menu/components`)

- **`MenuBrowser`** (guest): header that scrolls away, sticky toolbar (search, filters, Favourites + category chips), "Order again" and featured rows, dish cards, item sheet, bottom bar. Table orders plug in through `ordering` (`features/menu/ordering.ts`); without it the menu is only for reading.
- **`MenuCard`**: phones — a row in a grouped card (`min-h-24`, 17px name, 2-line description, bold 17px price, 88px `rounded-xl` thumbnail on the right **only when there is a photo**, inset hairline between rows); from 640px — a `rounded-2xl border bg-white` card with a 4:3 photo and `PricePill`. One markup, responsive classes.
- **`FeaturedCarousel`**: scroll-snap cards 84% (60% ≥ sm) width; dots (visual) + ←/→ buttons (44px).
- **`ItemSheet`**: photo with heart and close on it, badges, name, description, price, "Goes well with". Bottom sheet, centred from 768px. Size, note and Add only with `ordering`.
- **`PricePill`**: formatted PKR price from minor units.
- **`MenuEditor`**, **`MenuToolbar`**, **`ItemDialog`**, **`CategoryDialog`**, **`AvailabilityBoard`** (dashboard) — see `docs/menu-dashboard.md`.

### 7.5 Navigation components

- `TabBar` + `MoreTabButton` (dashboard mobile), `MobileNav` (sheet), `NavLinks` (sidebar), `RestaurantSwitcher`, `SettingsBack`.
- `SiteHeader`, `SectionNav`, `MobileSiteMenu`, `SiteFooter` (marketing).
- `AdminNav` (super admin, `variant="sidebar"` or inline chips on mobile).

### 7.6 Feedback & status

- **Toasts:** `sonner`, top-center, light theme, popover colours, lucide icons. Toasts only after the server confirms; errors also toast. Prefer inline confirmation for in-place actions (copy → button state change).
- **Badges** (`ui/badge.tsx`): `rounded-full text-xs`. `default` (black) = Live/positive; `outline` = neutral status. Status dots: `size-1.5 rounded-full`.
- **Count badges:** black pill, white 12px `font-bold tabular-nums` (`h-5`), caps at `99+`, `sr-only " new"`.
- **Progress:** `h-1.5–2 rounded-full` track `bg-muted`/`bg-white/15`, fill lime(-strong), `role="progressbar"` with values.

### 7.7 Page-state components (`dashboard/page-states.tsx`)

`PageHeader` (title, description, actions; `rise`), `EmptyState` (dashed border, icon circle, title, body, one action), `NoRestaurantState`, `ForbiddenState`, `PageSkeleton`. Reuse these — don't hand-roll empty/forbidden screens.

### 7.8 Other shared

`CopyButton`, `CopyIconButton`, `CopyLinkButton`, `ImageUpload` (browser resize → signed Cloudinary upload), `Turnstile`, `Honeypot`, `RouteError`, `FormField`, `FormError`, `LivePreview` + `PreviewFrame` (iPhone-frame iframe), `InstallCard`, `PrintButton`, `AutoRefresh`.

---

## 8. Layouts — app shells

### 8.1 Root (`src/app/layout.tsx`)

`<body class="flex min-h-full flex-col">` → `NavMarker` (sets `data-navigated` for `push-in`),
page, `Toaster` (top-center), `ServiceWorkerRegistrar`. Viewport `viewport-fit=cover`,
theme colour `#111111`.

### 8.2 Marketing shell (`MarketingShell`)

```
┌──────────────────────────────────────────────┐
│ SiteHeader (sticky, solid, h-16)             │
│ Logo · section links (lg) · Sign in · [Get   │
│ started] · ☰ (mobile)                        │
├──────────────────────────────────────────────┤
│ main: Hero → Features → How it works →       │
│       Pricing → About → Contact → CtaBand    │
├──────────────────────────────────────────────┤
│ SiteFooter: brand+WhatsApp | Product |       │
│ Company | Legal  (1 → 2 → 4 cols)            │
└──────────────────────────────────────────────┘
```

One-page site: header links scroll to `#features`, `#how-it-works`, `#about`, `#contact`;
`/pricing` is its own page. Sections use `Section` (eyebrow, H2, intro, `cv-auto` for lazy rendering).

### 8.3 Guest shell (`/b/[slug]`, `/b/[slug]/menu`, `/feedback/[slug]`)

No Mooko chrome. Full-bleed on phones; from `sm` a centred `max-w-xl` card with
`rounded-3xl border` on the `#F7F7F5` canvas (`sm:py-6`). Footer "Powered by Mooko".

### 8.4 Dashboard shell (`src/app/dashboard/layout.tsx` + `DashboardChrome`)

**Desktop ≥ 1024px**
```
┌────────────┬─────────────────────────────────────┬──────────┐
│ Sidebar    │ main (max-w-84rem, py-10, px-8)     │ Live     │
│ w-64       │                                     │ preview  │
│ white      │ PageHeader                          │ (≥1280px │
│ Logo       │ content…                            │ on Home  │
│ Switcher   │                                     │ & Menu)  │
│ Nav (6)    │                                     │ sticky   │
│ ─────────  │                                     │          │
│ Super Admin│                                     │          │
│ email      │                                     │          │
│ Sign out   │                                     │          │
└────────────┴─────────────────────────────────────┴──────────┘
```

**Phone / tablet < 1024px**
```
┌──────────────────────────────┐
│ Header 52px (sticky, solid)  │  Restaurant name ⌄ (switcher)
├──────────────────────────────┤
│ main  pt-6 pb-28  safe-px    │
│                              │
├──────────────────────────────┤
│ TabBar 49px + safe area      │  Home · Menu · QR & NFC · Feedback · More
└──────────────────────────────┘
```

- Header: the restaurant name is the bar title — a 44px `RestaurantSwitcher variant="bar"` (name + chevron) with several restaurants, plain 17px text with one. The Mooko logo lives in the More sheet and the desktop sidebar.
- Nav items (role-filtered, `nav-config.ts`): **Home, Menu, QR & NFC, Feedback, Analytics, Settings**. Profile, Branches and Team live under Settings (`also` prefixes keep Settings active).
- Tab bar: solid white with a top hairline; only the 4 daily tabs the role can open + **More** (full nav sheet with switcher, footer). With table orders on, Orders takes the place of QR & NFC. 24px icons, 12px semibold labels.
- Active tab: black label and a filled/heavier glyph (Lucide has no filled set: enclosed shapes get `fill-current`, Feedback swaps to a solid bubble, Menu gets a heavier stroke). No pill. `aria-current="page"`.
- Feedback unread count badges on sidebar and tab.
- `scroll-padding` clears the sticky header and tab bar for anchors/focus.
- Staff role: no Home → redirected to `/dashboard/menu` (availability board).
- Everything `print:hidden` except main content.

### 8.5 Super Admin shell (`src/app/super-admin/layout.tsx`)

Deliberately **dark** to signal "platform mode".

- Desktop: black sidebar w-64 — inverted logo + lime **ADMIN** tag, restaurant search (GET form, works without JS), `AdminNav`, footer (Restaurant dashboard, Sign out).
- Mobile: black top bar h-14 (logo, ADMIN, Dashboard, Sign out) + inline `AdminNav` and search above content.
- Main `max-w-6xl`. MFA gate (AAL2) shows **no** nav or search until passed.

### 8.6 Auth shell (`AuthShell`)

Centred column `max-w-sm`, vertically centred, `safe-*` padded: Logo (link home) → H1 →
description → form (`mt-8`) → footer links (`mt-8 text-sm muted`). Used by `/login`,
`/register`, `/forgot-password`, `/auth/verify`, onboarding steps.

---

## 9. Layouts — page by page

### 9.1 Marketing

| Route | Layout |
|---|---|
| `/` | Hero: 2-col on lg (`1.1fr 1fr`): lime eyebrow pill (NFC icon) → H1 "One tap. Everything connected." → paragraph → [Register your restaurant] (black pill) + [See how it works] (outline pill) → trust line. Right: `PhoneIllustration` (tilted phone, floating feedback + stats cards, Wi-Fi sheet). Then Features, How it works, Pricing, About, Contact sections, lime `CtaBand`. |
| `/pricing` | `PageIntro` + plans rendered **from the `plans` table** (no hard-coded prices). |
| `/privacy`, `/terms` | `LegalPage` — readable prose column. |
| `/install` | Install steps: iPhone (Share → Add to Home Screen), Android, desktop. |
| `/offline`, `/unavailable`, `/t-not-found` | Single centred message + one action. |

`PhoneIllustration` uses an invented example café ("Chai Courtyard") and is `aria-hidden`
decoration — the only place invented content is allowed, because it's clearly a mockup.

### 9.2 Guest restaurant page — `/b/[slug]`

Built from the owner's design (2026-12-31). One column up to 1023px; from 1024px two equal columns
(`max-w-5xl`): who and what on the left, dishes and details on the right.

```
Left                                  Right
Hero, black card (rounded-3xl)        Today's pick (photo card, h-80)
  cover, status badge, share          Guests love: Popular / Favourites
  logo, greeting, name                  cards of 176px, three per row on desktop
  rating · category · city            Panel with folds
  description, social links             Opening hours, Contact, Find us
Lime menu card
Wi-Fi · Directions · Feedback · Review
Stamp card with Mooko                 Powered by Mooko
```

- Sections are owner-toggleable (`r.sections`): menu, wifi, feedback, reviews, contact, hours, socials, branches. Hidden section = not rendered, never an empty block.
- **Today's pick** is the first dish the owner marked Featured that is in stock and has a photo. **Popular** is the other featured dishes, not sales numbers. Every card opens that dish on the menu (`/b/<slug>/menu?dish=<id>`; the menu removes the query at once). Hearts use the same on-device favourites as the menu (`use-favourites.ts`).
- **Stamps:** the page is cached for everyone, so it shows the offer first and loads the guest's own card after (`cardSnapshotAction`), again whenever the guest comes back to the page. Mooko's size and the room beside it follow the block's width (`.mascot-row`).
- **Cover:** the photo fades out through a mask (`COVER_FADE`), not a dark layer on top, which left a thin line at the edge.
- **Address:** not in the hero (owner, 2026-12-31); it is under Find us, and Directions opens the map.
- Swipe left → menu. Track events via `Tracker` + `data-track` attributes.
- Skeleton mirrors layout (hero, menu card, tiles).

### 9.3 Guest menu — `/b/[slug]/menu`

```
┌─────────────────────────────┐
│ (←) Restaurant Name         │  scrolls away
│     Menu · address          │
├─────────────────────────────┤
│ (🔍 Search the menu     ) (≡)│  sticky toolbar; ≡ opens the filter row
│ (♡ Favourites)|(Starters)(… │  active category black, active filter lime
├─────────────────────────────┤
│ Featured (22px)             │  256px snap cards; hidden while filtering
│ Starters (22px)    8 dishes │
│ ┌──────────────────────────┐│  one card per dish, 2 columns when the
│ │ badges             ┌───┐ ││  page is ≥ 768px wide
│ │ Name (wraps)       │  ♡│ ││  112px photo (96px under 360px)
│ │ Description, 2 lines  +│ ││  + only on /o/[code]
│ │ PKR 650  700       └───┘ ││  sold out: soft card, struck price
│ └──────────────────────────┘│
│ (✦ Help me choose)       (↑)│  Mooko sits on it; ↑ makes way for
│                             │  "View order · 2   PKR 1,040"
└─────────────────────────────┘
```

- Search: client-side, accent/case-insensitive, all words in any order, plurals; matches name, description, tags and category. Esc clears (Esc again blurs). Hydration-safe (adopts text typed before JS).
- Filters: Vegetarian and Spicy (only when a dish carries the tag) and "Under PKR X", a round price near the middle of this menu, only when it splits the menu. They combine with search and favourites.
- Favourites: dish ids in `localStorage` per restaurant, on that device only.
- Help me choose: Mooko asks up to three questions built from the menu (mood = food, drinks, sweets, drink + bite or a category; taste; budget) and stops as soon as three dishes or fewer are left. Answers that find nothing are not shown. "Surprise me" skips the questions. Results: three dishes in stock (favourites, then dishes with the taste in their name, featured, with a photo; categories take turns; "Surprise me" is always a mix of food, drink and sweet) with the reason on each, or a drink with a bite; "Show others" / "Another pair"; each answer is a chip that changes only that answer. Kept while the guest is on the menu, so looking at a dish loses nothing. What a dish is and tastes of is read from the owner's own names and descriptions (`dish-facts.ts`); "vegetarian" only from the owner's tag. Water and add-ons are never suggested. With a dish in the bag the button says "Help", and Mooko sits in the middle of it with the smile in view. Hidden with fewer than 6 dishes in stock. Rules in `guest-picks.ts`.
- Help me choose with AI (`V2_AI_PICKS`, 2027-01-01): a text field above the tiles ("Say it in your own words"). No AI note under it (owner 2027-01-01); the results and `/privacy` say it. The AI only picks dishes from the list it gets; code checks budget and stock. Results use the same cards, with "Picked by AI from this menu. Ask staff about allergies." The tiles never use AI and stay there when it fails.
- Tap card → `ItemSheet` (close button and swipe down) with "Goes well with" (a drink with food), else "You might also like"; sold out: "Try instead". No ordering here; table orders are `/o/[code]`, which reuses this browser. With V2_ORDERS on and an active table, the menu says to scan the table's code.
- Table orders: + drops the dish's photo into the order button; after that Mooko may offer one thing that goes with it (at most twice a visit). Order page `/orders/[id]`: Mooko says the status, black card with four steps.
- States: empty menu ("Menu coming soon"), no match, no favourites, sold out. A category without dishes is not shown.

### 9.4 Guest feedback — `/feedback/[restaurantSlug]` (and sheet)

Headline "How was your visit?" → 5-star overall rating (words per rating) → highlight chips
(Food, Service, Vibe, Space) → optional message (2000 max) → optional photo → name + phone
(grouped field card) → Turnstile + honeypot → lime **Send feedback** → privacy line "Your
feedback is private and goes directly to the restaurant." Success screen only after server
success. Google review link offered to **everyone**, before and after, regardless of rating
(no review gating).

### 9.4b Stamp card (V2) — `/me/card/[slug]`

Owner's design, 2026-12-31. Parts in `features/loyalty/components`; words and dates in `card-snapshot.ts`.

- One column, two from 1024px: Mooko with a bubble on the black card, then rewards, recent stamps, how to earn.
- **Stamps** can be tapped: when and where each came from (`getStamps` reads the ledger; stamps taken back are left out).
- **Pass:** QR and typed code in a sheet. A reward that can be used puts the code on the card itself. A new code cancels the last one, so the page holds a single one (`use-live-code.ts`), only while it is shown, and never shows an old one while the next loads.
- **New stamp:** the open page asks every 4 seconds. The stamp drops onto its slot, the number rolls, confetti; a full card does a wave. Reduced motion: the finished card at once.
- **Share my card:** a 1080 × 1920 picture in black, lime or light, made on the phone (`share-picture.ts`). It never carries the code.
- **States:** not joined, reward waiting but number not confirmed, offline (the pass needs a connection), paused, table order not paid yet.

### 9.4c Guest profile (V2) — `/me`

Owner's design, 2027-01-02. `features/customers/components/guest-profile.tsx`; words in `profile-view.ts`.

- Black card (name, Pass, counts, Mooko's tip), then Rewards, Saved, Account in one segmented pill (`Tabs segmented`). From 1024px the card stays in view on the left. The tab is in `?tab=`; `#me-whatsapp`, `#me-birthday`, `#me-email` and `#me-name` open that field.
- **Counts** are rewards ready, cafés and saved dishes. Stamps are never added up across cafés: each card is its own.
- **Pass:** the same sheet and live code as on the stamp card, one café at a time. Guests can't stamp their own card.
- **Saved** reads the favourites in this browser; the server only adds names and prices (`saved-dishes.ts`). A dish stays in the list after its heart is turned off, until the page is opened again.
- **Left out of the design:** a member number (codes are per café and last 5 minutes), a code sent by WhatsApp (Mooko never messages), the birth year, alert switches (chosen per café on its stamp card).

### 9.5 Dashboard pages

| Route | Layout |
|---|---|
| `/dashboard` (Home) | **New café** (a core setup item open and under 20 scans): `SetupHome` in place of the hero: greeting, black card with the count and Mooko, to-do list, Done chips, scans and feedback of the last 7 days. Later the same list shows as one card (this replaced `SetupCard`). `flex gap-8`. **Phones:** `HomeHero` (logo, name + status, address, page URL; no stats) → **at most one card**: plan banner (owner) if any, else `SetupCard` → `InstallCard` only when nothing else needs attention → Quick actions 2×2 large tiles (24px icon, 16px label) → Latest feedback → `HomeStats` "Last 7 days" 2×2 white tiles (24px values) → At a glance. **Desktop:** stats inside the hero, plan banner and setup card together, quick actions 4 across, Latest feedback + At a glance side by side, `LivePreview` (≥1280px; plain phone frame, no notch, no shadow). `AutoRefresh`. |
| `/dashboard/menu` | Owner/manager: menu editor (summary line, pinned search + category chips, stacked category cards with item rows, Available switches, ⋯ menus, floating Add item on mobile, live preview ≥1280px). Staff: availability board. Full detail: `docs/menu-dashboard.md`. |
| `/dashboard/qr` | `grid lg:grid-cols-5` top area (QR preview + link actions), "Your codes" grid (1 → 2 → 3 cols) of access-point cards, numbered how-to steps (1 → 2 → 4 cols). Copy: "Your QR code always opens your restaurant's Mooko profile." |
| `/dashboard/qr/print` | Table-stand cards (see §17). |
| `/dashboard/feedback` | Inbox: segmented status filter (New / Reviewed / Archived / All), rating + sort menus, search, pagination; `FeedbackCard` with ratings, highlights, message, photo, contact, date, mark reviewed. |
| `/dashboard/analytics` | Segmented range (7 / 30 / 90 days) + custom From/To, metric tiles with definitions, charts. Only reliably tracked metrics; no revenue claims. |
| `/dashboard/settings` | Hub: `InstallCard` (hides itself when installed/dismissed), then grouped lists "Restaurant" (Profile, Branches, Team, Notifications & region) and "Account" (Subscription & billing — owner only, Your account, Security). `max-w-2xl`. Sub-pages use `SettingsBack`. |
| `/dashboard/profile` | Tabbed/sectioned form: basics, photos, contact, location, hours, Wi-Fi, socials, page sections, Google review; publish. |
| `/dashboard/branches`, `/dashboard/staff` | Phones: one inset grouped list (17px titles, 15px subtitles, inline actions); cards from 640px. Dialogs for add/edit, invite, assign branches. |
| `/onboarding` | Six steps, one thing per screen, in a 430px column (`setup-wizard.tsx`, `setup.css`): numbered chips with the current step in black, big heading, and one floating white bar with the main button. No auth shell. |

### 9.6 Super Admin pages

Overview metrics; Restaurants list (filters, search `?q=`), create, detail (tabs); Users;
Categories; Plans; Subscriptions; Payments (+ detail review); Payment settings; Brand page;
Inbox; Audit logs. Standard pattern: `PageHeader` → filters row → table (cards on mobile)
→ pagination. Customers page hidden until V2.

---

## 10. Interaction patterns

| Pattern | Where | Rules |
|---|---|---|
| **Bottom sheet** | Guest Wi-Fi, Directions, Feedback, Item details; mobile nav (More) | `side="bottom"`, `rounded-t-3xl`, grab handle `h-1.5 w-12 bg-black/10`, `max-w-lg`, `safe-pb`, row text 16–17px, labels 13px, one primary action (h-12) + ghost **Done**. Close button `size-11` hit area. Scrim `bg-black/35`, no blur. |
| **Dialog** | Dashboard create/edit (category, item, branch, invite, access point) | **Phones (< 640px): iOS page sheet** — slides up, stops 12px below the safe area, `rounded-t-3xl`, grab handle, scrim `bg-black/35`; header row **Cancel** (left) · title 17px semibold centred · empty; scrollable body; sticky bottom bar (solid, top hairline) with full-width 48px primary above the safe area. **≥ 640px:** centred dialog with ✕. `dirty` prop: Cancel / Esc / tap outside ask **"Discard changes?"** (Keep editing / Discard). `DialogCancel` honours that check. Focus first field on desktop; after failed save focus first invalid field. |
| **Segmented control** | Analytics range, feedback status | `ui/segmented.tsx`; 2–4 exclusive options; chips stay for scrollable category lists and multi-select highlights. |
| **Alert dialog** | Destructive confirms | Explicit verb on the button ("Delete category"), say what else is lost. |
| **Accordion** | Guest hours/branches, setup "done" list, item "More details" | Native `<details>`, chevron rotates. |
| **Chips** | Menu categories, feedback highlights, quick-pick category names | `min-h-11 rounded-full px-4`, lime when selected, `aria-pressed`. Horizontal scroll with `no-scrollbar` and edge-bleed (`-mx-4 px-4`). |
| **Carousel** | Featured items | CSS scroll-snap; buttons for non-touch; dots decorative (`aria-hidden`). |
| **Copy** | Wi-Fi password, page URL, QR link | Button changes state in place ("Password copied" / ✓), `aria-live` announcement, fallback reveals text if clipboard fails. |
| **Swipe** | Profile → menu | Additive only; there's always a visible button. |
| **Search** | Guest menu (client), menu editor (client), feedback & admin (server GET) | `type="search"`, `enterKeyHint="search"`, clear ✕, Esc clears. |
| **Switch** | Item availability, section toggles | Immediate save, optimistic only where the server confirms quickly; revert + toast on failure. |
| **Live preview** | Dashboard Home & Menu (≥1280px) | iPhone-frame iframe, view-only, reloads after save. |

**Navigation conventions:** back = top-left round 44px button; primary action = bottom
of sheet / right of header on desktop, full-width on mobile; external links open new tab
with `rel="noopener noreferrer"`; destructive actions never the default focus.

---

## 11. States

Every data view designs all of these. Spec §12.

| State | Pattern |
|---|---|
| **Loading** | `Skeleton` shaped like the final layout (`PageSkeleton`, `ProfileSkeleton`, `DashboardChromeSkeleton`); `aria-busy="true"`. Inline: `Loader2Icon animate-spin` + "Loading…". Buttons: disabled + spinner while pending (`useTransition`). |
| **Empty** | `EmptyState`: dashed border, icon circle, title, one-sentence body, one action. Guest: "Menu coming soon — Ask our team what's on today." |
| **Error** | Inline field errors (`text-sm text-destructive`, `aria-invalid`, `aria-describedby`); form-level `FormError`; `role="alert"`; route errors via `RouteError`. Plain-language messages with a next step. |
| **Success** | Only after server confirmation. In-place state change preferred; toast for background actions; full success screen for feedback. |
| **Disabled** | `opacity-50 pointer-events-none`; explain why nearby if not obvious (e.g., plan limit notice). |
| **Forbidden** | `ForbiddenState` — "You don't have access to this page" + back. |
| **No restaurant** | `NoRestaurantState` — register or open Super Admin. |
| **Offline / unavailable** | `/offline` fallback; `/unavailable` when a restaurant's subscription lapsed ("temporarily unavailable"); `t-not-found` for unknown access points. |
| **Not live** | Dashboard shows why (pending approval, unpublished, paused) and the one action to fix it. |
| **Plan limits** | Notice at 80% and 100% of the plan's item limit. |

---

## 12. Forms

- **Server Actions + Zod** on the server (always), Zod in the browser only in dashboard/admin (`ZodJitless`); public pages stay Zod-free for bundle size.
- `FormField` = Label + control + hint *or* error, wired with ids (`describedBy`).
- Labels 15px medium (phones), hints 13px, errors 14px destructive **with an icon** (`FormField`).
- Inputs: 48px / 16px on phones and tablets, 36px / 14px on desktop (`ui/input`); textareas `min-h-28` on phones; `rounded-xl`, `border-input` (#D4D4CE). Mobile font ≥16px.
- **Grouped fields** (guest feedback): `rounded-2xl border bg-muted/50`, rows turn white on focus-within.
- Character counter appears only from 80% of the limit; fields stop at the limit.
- Optional fields say "(optional)"; required errors are specific ("Tap a star to rate your visit.").
- Focus moves to the first invalid field after a failed submit.
- Idempotency: create forms send a request id (`useRequestId`) so double taps don't duplicate.
- Public forms: Turnstile + honeypot; never block on JS for reading content.
- Money typed as "650" / "650.50", stored as minor units; shown as `PKR 650`.
- Phone numbers formatted for display (`formatPhoneForDisplay`); `formatDetection.telephone=false` globally so iOS doesn't auto-link random numbers.
- Enter submits the primary action; "Add & add another" keeps the dialog open for fast entry.

---

## 13. Content & voice

- **Plain, warm, short.** Write for a café owner on a phone, and for a guest at a table.
- Sentence case for everything: buttons, headings, labels ("View menu", "Copy password", "Send feedback").
- Buttons are verbs + object. No "Submit", "OK", "Click here".
- Explain consequences, not mechanics: "Your page is offline. Choose a plan to bring your QR codes and page back."
- Never promise what we can't do: Wi-Fi sheet says "Just copy the password", then "Open your phone's Wi-Fi settings" — never "connect automatically".
- Numbers: `Intl.NumberFormat`, dates `en-PK`/`en-GB` in the restaurant's time zone (default `Asia/Karachi`); currency PKR.
- Plurals handled ("1 item" / "2 items").
- Approved key copy: hero "One tap. Everything connected."; feedback "How was your visit?" and "Your feedback is private and goes directly to the restaurant."; QR "Your QR code always opens your restaurant's Mooko profile."
- **Banned words/features in V1 UI:** loyalty, points, stamps, rewards, wallet, membership, terminal, order, checkout, cart, book, reserve.

---

## 14. Accessibility

Target: **WCAG 2.2 AA**.

- **Contrast:** all text ≥ 4.5:1 (muted text token chosen for this); on lime use black; on black use white/60+.
- **Touch targets ≥ 44×44:** `hit-target` utility on small controls; tiles/rows `min-h-11` – `min-h-16`. Smaller targets keep ≥ 8px spacing; full-size targets may touch (grouped rows), never overlap (WCAG 2.5.8; enforced in `responsive.spec.ts`).
- **Focus:** visible on every interactive element — `focus-visible:ring-[3px] ring-ring/50` (buttons/inputs) or `outline-2 outline-offset-2 outline-ring` (tiles/links). Never remove without replacement.
- **Semantics:** one `h1` per page; `CardTitle` is `h2`; landmarks (`nav aria-label="Quick actions"`, `"Quick navigation"`, `"Socials"`); `aria-current="page"` on active nav; `aria-pressed` on toggles/chips; `role="progressbar"` with values; `role="alert"`/`"status"` on banners.
- **Screen-reader text:** counts ("3 new"), ratings ("4.7 out of 5, 128 guest ratings"), hidden passwords, external-link hints ("opens in a new tab").
- **Live regions** for search results and copy confirmations.
- **Not colour alone:** sold out = grayscale + label; status = dot + text.
- **Reduced motion / reduced transparency** fully respected (§6).
- **No-JS resilience:** guest page, accordions, admin search work before hydration.
- **Zoom:** `text-size-adjust: 100%`; layouts reflow to 320px without horizontal scroll.
- Decorative images `alt=""`; logos `alt="{name} logo"`; QR images describe the URL.

---

## 15. Responsive & device rules

**Breakpoints (Tailwind):** `sm` 640 · `md` 768 · `lg` 1024 · `xl` 1280.
**Test widths:** 320, 375, 390, 430, 768, 1024, 1440 (`tests/e2e/responsive.spec.ts`).

| Breakpoint | Change |
|---|---|
| < 360 | Hide decorative extras (e.g., dish thumbnails in View menu `max-[359px]:hidden`) |
| `sm` 640 | Guest page becomes a framed card; dialogs stop being page sheets; phone type scale ends |
| `md` 768 | Menu grid 2 → 3 cols; dashboard 2-col card rows |
| `lg` 1024 | Dashboard/admin sidebar replaces header + tab bar; marketing hero 2-col; footer 4-col |
| `xl` 1280 | Live preview panel appears |

**Device rules**
- Mobile-first; **no horizontal overflow at 320px** (`html { overflow-x: clip }` is a safety net, not a fix).
- Safe areas: `safe-px`, `safe-pt`, `safe-pb`, tab bar `pb-[max(0.25rem,env(safe-area-inset-bottom))]`; `viewport-fit=cover`.
- `min-h-dvh` / `h-dvh`, not `vh`.
- No tap highlight; no text selection or iOS callout on buttons; `overscroll-behavior-x: none`.
- Scrollbars: none on public pages; thin ones with a mouse in the dashboard and Super Admin (`[data-app-shell]`).
- Reload: the page returns to where it was without moving (`keep-place.tsx`), and entrance motion is off (`html[data-reload]`). The slide between menu and café page plays only on a real navigation (`nav-marker.tsx`).
- Tables become cards below `md`; long URLs truncate with copy buttons.
- Hover effects are enhancements only; every hover has a tap equivalent.
- Browsers: iOS Safari + PWA, Android Chrome + PWA, Samsung Internet, iPad, desktop Chrome/Edge/Safari/Firefox.

---

## 16. PWA

Full detail in `docs/pwa.md`. UI-relevant parts:

- Standalone, theme `#111111`, background `#FFFFFF`, maskable icons, dashboard shortcuts.
- **Install:** dashboard `InstallCard` (dismissible, uses captured `beforeinstallprompt`); `/install` page with iPhone/Android/desktop steps. Installing is always optional.
- **Update:** toast "A new version of Mooko is available" → Refresh. First install never reloads.
- **Offline:** failed navigations show `/offline`. Service worker **never caches** `/api`, `/wallet`, `/dashboard`, `/terminal`, `/super-admin`, `/auth` (and login/RSC). **No offline mutation queues** — forms show an error when offline, they don't pretend to save.
- Sign-out clears runtime caches on the device.

---

## 17. Print

- Dashboard chrome, tab bar, sidebar, action bars: `print:hidden`. Main: `print:max-w-none print:p-0`.
- `/dashboard/qr/print`: table-stand cards, 1 → 2 cols on screen, **2 per row in print**, `break-inside-avoid`, dashed cut lines (`print:border-dashed`), QR `6cm`, lime label kept with `[print-color-adjust:exact]` plus a black border fallback. Screen-only warnings are hidden in print.

---

## 18. Hard rules checklist

Before shipping any UI change:

- [ ] No loyalty/rewards/wallet/terminal/customer-account/ordering UI.
- [ ] No mock data, fake toasts, invented numbers, or dead buttons.
- [ ] Brand tokens only; lime used sparingly; black text on lime.
- [ ] 320px: no horizontal overflow; safe areas respected; tab bar doesn't cover content.
- [ ] Touch targets ≥ 44px; visible focus everywhere.
- [ ] Loading, empty, error, success, disabled, forbidden states designed.
- [ ] Success only after server confirmation.
- [ ] Text contrast ≥ 4.5:1.
- [ ] Reduced motion checked; no idle loops on app screens; no `backdrop-blur`.
- [ ] Press = dim, not scale.
- [ ] Images sized (no layout shift); above-fold images prioritised.
- [ ] Guest pages readable without JS and without login.
- [ ] Private routes not cached by the service worker.
- [ ] `pnpm typecheck && pnpm lint && pnpm test && pnpm build` green; e2e responsive spec passes.

---

## 19. Known gaps & discrepancies

| Item | Status |
|---|---|
| Base design (`DESIGN_BASE.md`) vs `UI_REFINEMENT.md` | Base design wins (owner, 2026-12-06): no frosted glass (brief asked for frosted bars), 12/16/24px radii (brief: 12/20/28), 220/150ms sheet motion. `UI_UX_SPEC.md`'s older colours (`#777C73`, `#E7E9E2`) are superseded. `CLAUDE.md` brand line updated. |
| Refinement brief items skipped | Large-title → inline header title on scroll (optional); swipe-down to dismiss dialogs; menu editor All / Available / Sold out filter (no such filter exists); grouped rows for the feedback inbox (being redesigned separately), QR/NFC cards (they show the QR) and admin lists; segmented controls are 44px on touch (brief 40px) for the hit-target rule; desktop count badges grew to 12px; marketing mockup illustrations keep 8–11px text. |
| Base design items not adopted in V1 | Loyalty Wallet, stamps, staff terminal, stamp-pop motion (V2). Its HTML sticker sheets (`components/*.html`) aren't in the repo. Phone type stays larger than its desktop-sized scale (§3.1). |
| Spec's desktop dashboard **top bar** (page title, branch selector, notifications, profile menu) | Not built; sidebar footer + feedback badges cover it in V1. |
| Spec lists separate `/how-it-works`, `/features`, `/about`, `/contact` pages | Implemented as sections of the one-page home (`/#…`). |
| Spec menu routes `/dashboard/menu/categories` and `/items` | Single editor at `/dashboard/menu` (redesign reverted → `backup/menu-builder-redesign`). |
| Item sizes/variants | Backend supports them; UI hidden (see `menu-dashboard.md`). |
| Super Admin Customers page / total customers | Hidden until V2 (decision D20). |
| Dark mode | Not in V1. |
| Remaining items from `docs/UI_UX_GAP_ANALYSIS.md` | Check that file for the latest status. |

---

## 20. File map

| Concern | Path |
|---|---|
| Tokens, base styles, motion, utilities | `src/app/globals.css` |
| Fonts, viewport, metadata, toaster | `src/app/layout.tsx` |
| shadcn primitives | `src/components/ui/*` |
| Logo | `src/components/brand/logo.tsx`, `public/logo/logo.svg` |
| Dashboard shell & nav | `src/app/dashboard/layout.tsx`, `src/components/dashboard/{dashboard-chrome,nav-config,nav-links,tab-bar,mobile-nav}.tsx` |
| Page states | `src/components/dashboard/page-states.tsx` |
| Dashboard home | `src/app/dashboard/page.tsx`, `src/components/dashboard/{home-hero,live-preview,preview-frame}.tsx` |
| Super Admin shell | `src/app/super-admin/layout.tsx`, `src/features/super-admin/components/*` |
| Auth shell | `src/components/auth/auth-shell.tsx` |
| Marketing | `src/app/page.tsx`, `src/components/marketing/*` |
| Guest profile | `src/app/b/[slug]/page.tsx`, `src/features/public-page/components/*` |
| Guest menu | `src/app/b/[slug]/menu/page.tsx`, `src/features/menu/components/public/*` |
| Feedback | `src/features/feedback/components/*` |
| PWA | `src/components/pwa/*`, `public/sw.js`, `src/app/manifest.ts`, `docs/pwa.md` |
| Base design (source of truth) | `docs/DESIGN_BASE.md` |
| Phone refinement brief | `docs/UI_REFINEMENT.md` |
| Owner UI spec / gap analysis | `docs/UI_UX_SPEC.md`, `docs/UI_UX_GAP_ANALYSIS.md` |
| Menu dashboard detail | `docs/menu-dashboard.md` |
| UX guidance skills | `.claude/skills/ui-ux-pro-max`, `.claude/skills/apple-design` |
