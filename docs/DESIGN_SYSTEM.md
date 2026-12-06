# Mooko — Design Language, Layouts & UI/UX Reference

> One document for everything UI/UX in Mooko V1: principles, tokens, typography, motion,
> components, page layouts, interaction patterns, states, accessibility, responsive and PWA
> rules. Written from the code on `production-readiness` (2026-12-06).
>
> **Sources of truth, in order:** the code (`src/app/globals.css`, `src/components/**`) →
> `docs/UI_UX_SPEC.md` (owner's spec) → this document (describes and explains both).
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
| **iOS-native feel on the web** | Bottom sheets, bottom tab bar, frosted bars, press-dim feedback, iOS easing curve, safe areas, 44px targets. |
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
| Lime strong | `#B4E34F` | `bg-brand-lime-strong` | Hover on lime buttons; progress bar fill |
| White | `#FFFFFF` | `bg-white`, `bg-card`, `bg-surface` | Cards, sheets content, inputs |
| Background | `#F8F9F6` | `bg-background` | Page canvas (warm off-white) |
| Secondary / muted bg | `#F0F2EC` | `bg-muted`, `bg-secondary` | Icon wells, skeletons, grouped field backgrounds, hover tints |
| Border | `#E7E9E2` | `border`, `border-border` | Hairlines, dividers, inputs |
| Foreground | `#171914` | `text-foreground` | Body text and headings |
| Muted text | `#6B7066` | `text-muted-foreground` | Secondary text, hints, labels |
| Destructive | `#D92D20` | `text-destructive`, `bg-destructive` | Errors, delete |
| Success | `#2F7D32` | `text-success`, `bg-success/10` | Done ticks, "copied" notes |

**Why `#6B7066` and not `#777C73`:** the spec's secondary grey fails WCAG AA (4.27:1 on
white). `#6B7066` passes on white, background and muted (5.08 / 4.81 / 4.50).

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
- **Hairline rings over borders** for floating cards: `ring-1 ring-black/[0.05–0.06]` + `shadow-[0_1px_2px_rgb(0_0_0/0.04)]`.
- **Frosted bars:** `bg-background/80` or `bg-white/80` + `backdrop-blur-xl backdrop-saturate-150`, with `border-black/5`.
- Never use opacity to dim *text* that must stay readable (see `reveal`, §6).

---

## 3. Typography

Fonts load via `next/font` in `src/app/layout.tsx`:

| Role | Font | Weights | Token |
|---|---|---|---|
| Headings, numbers in stat tiles, card/tile labels | **Plus Jakarta Sans** | 600, 700, 800 | `font-heading` (auto on `h1–h4`) |
| Body, UI, forms | **Inter** | variable | `font-sans` (default) |
| Wi-Fi network / password | system mono | — | `font-mono` |

All `h1–h4` get `font-heading tracking-tight` from the base layer.

### 3.1 Type scale in use

| Use | Classes | Tracking |
|---|---|---|
| Marketing hero H1 | `text-5xl sm:text-7xl font-extrabold leading-[1.02]` | `-0.035em` |
| Marketing page intro H1 | `text-4xl sm:text-6xl font-extrabold leading-[1.05]` | tight |
| Marketing section H2 | `text-3xl sm:text-4xl font-extrabold` | tight |
| Guest page restaurant name | `text-[1.75rem] sm:text-3xl font-extrabold leading-[1.1]` | `-0.025em` |
| Dashboard / auth page H1 | `text-2xl sm:text-3xl font-bold` | tight |
| Dashboard hero name | `text-xl sm:text-2xl font-bold` | tight |
| Stat values | `font-heading text-2xl font-extrabold tabular-nums` | — |
| Card title (`CardTitle`, renders `h2`) | `text-base font-semibold leading-snug` | — |
| Section head in menus | `font-heading text-base font-bold` | — |
| Body | `text-base` / `text-[0.9375rem]` on guest pages, `leading-relaxed` for descriptions | — |
| Secondary | `text-sm text-muted-foreground` | — |
| Meta / hints | `text-xs text-muted-foreground` | — |
| Eyebrow / group label | `text-xs–sm font-semibold uppercase tracking-wide(r) text-muted-foreground` | wide |
| Tab bar label | `text-[min(0.6875rem,15px)] font-semibold` | — |

**Rules**
- Size-specific tracking: bigger heading → tighter tracking (Apple-design rule). Body is never negatively tracked.
- `text-balance` on headings, `text-pretty` on intro paragraphs.
- `tabular-nums` on every count, price, stat and badge number.
- Inputs are **≥16px on mobile** (`font-size: max(16px, 1em)` in base) so iOS doesn't zoom.
- Truncate with `truncate` / `line-clamp-2`; long names and URLs use `break-words` / `break-all`, never overflow.

---

## 4. Shape, elevation, spacing

### 4.1 Radius

Base `--radius: 0.75rem` (12px). Scale: `sm` 7.2px · `md` 9.6px · `lg` 12px · `xl` 16.8px ·
`2xl` 21.6px · `3xl` 26.4px · `4xl` 31.2px.

| Element | Radius |
|---|---|
| Buttons (default) | `rounded-xl` |
| Marketing / pill CTAs, chips, badges, tab pill, URL pills | `rounded-full` |
| Cards, tiles, accordions, empty states, menu cards | `rounded-2xl` |
| Guest hero card, dashboard hero strip, social grid | `rounded-3xl` |
| Bottom sheets | `rounded-t-3xl` / `rounded-t-[28px]` |
| Marketing CTA band | `rounded-[2rem]` |
| Logo badge (guest) | `rounded-2xl` with 3px white border |
| Icon wells | `rounded-full` (guest tiles, socials) or `rounded-xl` (settings list, Wi-Fi rows) |

Nested radius: inner radius ≈ outer radius − padding. Don't put `rounded-2xl` inside `rounded-2xl` with 4px padding.

### 4.2 Elevation

Mooko is mostly flat. Three levels only:

| Level | Recipe | Use |
|---|---|---|
| 0 — flat | `border bg-white` | Lists, settings groups, menu cards, inputs |
| 1 — soft card | `shadow-[0_1px_2px_rgb(0_0_0/0.04)] ring-1 ring-black/[0.05]` | `Card`, action tiles, accordions, soft dashboard cards |
| 2 — floating | `shadow-2xl` (sheets) / `shadow-[0_6px_18px_rgb(17_17_17/0.16)]` (logo badge) / `shadow-[0_20px_50px_…]` (marketing floating cards) | Sheets, dialogs, logo over cover, marketing mockups |

### 4.3 Spacing

Tailwind 4px grid. Common rhythm:

- Inside cards: `--card-gap` 20px (24px ≥ sm), `--card-px` 16px (24px ≥ sm).
- Between stacked dashboard blocks: `space-y-6`; grid gaps `gap-3`/`gap-4`.
- Guest page stack: `space-y-4`, info list `space-y-2.5`.
- Page header bottom margin: `mb-6 sm:mb-8`.
- Marketing sections: `py-16 sm:py-24`, content `mt-10` after header.
- Horizontal page padding: **always** `safe-px` (min 1rem + safe-area inset); dashboards add `lg:px-8`.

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
- **No photo:** muted tile with a faint `UtensilsIcon`; no-logo → initials on lime; no-cover → branded gradient.
- **Decorative patterns:** `bg-dots` / `bg-dots-white` (marketing only).

---

## 6. Motion

All keyframes and utilities are in `globals.css`. Curve: **`--ease-ios: cubic-bezier(0.32, 0.72, 0, 1)`** (use `ease-(--ease-ios)`).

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
| `pressable` | dim to 0.72 on `:active`, instant; 160ms fade back | — | Every tappable tile/button |
| Sheets | slide from edge, open 400ms / close 250ms, iOS curve | — | `SheetContent` |
| `<details>` | height auto animation | 320ms | Accordions (where `interpolate-size` is supported) |

**Rules**
- Entrance motion starts **partly visible** (opacity 0.3, not 0) so content paints on the first frame (LCP on slow phones).
- `reveal` never fades — off-screen muted text must keep full contrast.
- Press feedback **dims, never shrinks** — scaling big tiles made them look like they drifted under the finger (commit `38f4796`).
- No slow idle loops on app screens (vestibular trigger). Marketing mockup cards arrive once, then rest.
- `prefers-reduced-motion: reduce` → every utility above is `animation: none`; smooth scroll off; `<details>` transition off; carousel uses `behavior: "auto"`.
- `prefers-reduced-transparency: reduce` → all `backdrop-blur` surfaces become solid `--background` (sheet scrims excluded).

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

Sizes: `default` h-9 · `sm` h-8 · `lg` h-11 · `icon` 36 · `icon-sm` 32 · `icon-lg` 40 · `xs` h-6.

**Product button recipes (outside the variant set):**
- **Lime CTA (guest primary):** `h-[3.25rem]/h-13 w-full rounded-2xl bg-brand-lime text-brand-black ring-1 ring-black/10 ring-inset hover:bg-brand-lime-strong` — Copy password, Send feedback.
- **Marketing pill:** `size="lg" h-12 rounded-full px-7 text-base` (+ `ArrowRightIcon`).
- **Banner pill:** `h-11 rounded-full bg-brand-black px-5 text-white` / lime variant on black.
- **Floating "Add item":** above the tab bar on < 1024px (menu editor).

One primary action per view. On guest pages the primary is lime; in the dashboard it's black, with lime reserved for "next step" nudges and active states.

### 7.2 Cards & surfaces

- **`Card`** (`ui/card.tsx`): `rounded-2xl` soft card; `CardTitle` renders a real `h2` (override with `as="h3"`).
- **Soft card** (`SOFT_CARD` in dashboard home): same recipe for link tiles.
- **Grouped list** (settings, Wi-Fi rows): `divide-y overflow-hidden rounded-2xl border bg-white`, rows `min-h-16 px-4 py-3`, trailing `ChevronRightIcon`.
- **Dark hero strip** (`HomeHero`): `rounded-3xl bg-brand-black text-white`, decorative lime blur glow, inner stat tiles `bg-white/[0.06] ring-white/10`.
- **Banners** (`BannerShell`): `rounded-2xl p-5`, `role="alert"` for danger, `role="status"` for info, one pill CTA.

### 7.3 Guest-page components (`features/public-page/components`)

| Component | Description |
|---|---|
| `ActionTile` / `ActionLinkTile` | 2-up quick-action tile: `min-h-[7rem] rounded-2xl` white soft card; black icon circle top-left, arrow top-right, bold label + 1-line hint bottom. Button form opens sheets; link form opens new tab. |
| `WifiButton` | Tile → bottom sheet: grab handle, black/lime icon, network + hidden password rows (Show/Hide), security type, lime **Copy password** (turns black/lime "Password copied" with `pop` tick), success hint, ghost **Done**. Password fetched on open via `POST /api/wifi`, never in the HTML. |
| `DirectionsSheet` | Tile → sheet: address, Open in Google Maps, phone/email/website, hours. |
| `FeedbackSheet` → `FeedbackForm` | Tile → sheet with the private feedback form (same form as `/feedback/[slug]`). |
| `OpenBadge`, `TodayHours`, `HoursList` | Open/closed status in restaurant time zone. |
| `CompactTitleBar` | Sticky mini header that appears after scrolling past the hero. |
| `ShareButton` | Web Share API, black/lime circle on the cover. |
| `SwipeNav` | Swipe left from profile → menu. |
| `InfoAccordion` (in page) | Native `<details>` row: icon, title, summary line, chevron rotates. Works before hydration. |

### 7.4 Menu components (`features/menu/components`)

- **`MenuBrowser`** (guest): sticky header, search, category chips, featured carousel, 2/3-col grid, item sheet.
- **`MenuCard`**: `rounded-2xl border bg-white`, 4:3 photo, category label (search only), 2-line name, 2-line description, meta line, `PricePill` bottom.
- **`FeaturedCarousel`**: scroll-snap cards 84% (60% ≥ sm) width; dots (visual) + ←/→ buttons (44px).
- **`ItemSheet`**: large image, name, description, price, availability. **No ordering.**
- **`PricePill`**: formatted PKR price from minor units.
- **`MenuEditor`**, **`MenuToolbar`**, **`ItemDialog`**, **`CategoryDialog`**, **`AvailabilityBoard`** (dashboard) — see `docs/menu-dashboard.md`.

### 7.5 Navigation components

- `TabBar` + `MoreTabButton` (dashboard mobile), `MobileNav` (sheet), `NavLinks` (sidebar), `RestaurantSwitcher`, `SettingsBack`.
- `SiteHeader`, `SectionNav`, `MobileSiteMenu`, `SiteFooter` (marketing).
- `AdminNav` (super admin, `variant="sidebar"` or inline chips on mobile).

### 7.6 Feedback & status

- **Toasts:** `sonner`, top-center, light theme, popover colours, lucide icons. Toasts only after the server confirms; errors also toast. Prefer inline confirmation for in-place actions (copy → button state change).
- **Badges** (`ui/badge.tsx`): `rounded-full text-xs`. `default` (black) = Live/positive; `outline` = neutral status. Status dots: `size-1.5 rounded-full`.
- **Count badges:** black pill, white `text-[10px]–xs font-bold tabular-nums`, caps at `99+`, `sr-only " new"`.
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
│ SiteHeader (sticky, frosted, h-16)           │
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
`rounded-3xl border` on the `#F8F9F6` canvas (`sm:py-6`). Footer "Powered by Mooko".

### 8.4 Dashboard shell (`src/app/dashboard/layout.tsx` + `DashboardChrome`)

**Desktop ≥ 1024px**
```
┌────────────┬─────────────────────────────────────┬──────────┐
│ Sidebar    │ main (max-w-84rem, py-10, px-8)     │ Live     │
│ w-64       │                                     │ preview  │
│ frosted    │ PageHeader                          │ (≥1280px │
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
│ Header h-14 (sticky,frosted) │  Logo ............ Restaurant name
├──────────────────────────────┤
│ main  pt-6 pb-28  safe-px    │
│                              │
├──────────────────────────────┤
│ TabBar (fixed, frosted)      │  Home · Menu · QR & NFC · Feedback · More
└──────────────────────────────┘
```

- Nav items (role-filtered, `nav-config.ts`): **Home, Menu, QR & NFC, Feedback, Analytics, Settings**. Profile, Branches and Team live under Settings (`also` prefixes keep Settings active).
- Tab bar shows only the 4 daily tabs the role can open + **More** (full nav sheet with switcher, footer).
- Active tab: lime pill behind the icon (`h-28px w-48px`), `aria-current="page"`.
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

```
┌─────────────────────────────┐
│ CompactTitleBar (on scroll) │
├─────────────────────────────┤
│ ┌─ Hero card (rounded-3xl) ┐│
│ │ Cover h-48   [Share ●]   ││
│ │ [Logo]        ★4.7 Open  ││  logo overlaps cover (-mt-9)
│ │ Restaurant Name (H1)     ││
│ │ Category · City          ││
│ │ Description              ││
│ └──────────────────────────┘│
│ ┌ View menu ● ─── ◉◉◉  → ─┐ │  lime, dish thumbnails, category hint
│ └──────────────────────────┘│
│ ┌ Wi-Fi ──┐ ┌ Feedback ─┐   │  quick actions, 2-up grid
│ └─────────┘ └───────────┘   │  (Wi-Fi, Feedback, Google review,
│ ┌ Review ─┐ ┌ Directions┐   │   Directions & contact — each only
│ └─────────┘ └───────────┘   │   if configured & section enabled)
│ ▸ Opening hours  Today 9–11 │  accordions
│ ▸ Our branches   2 more     │
│ SOCIALS                     │
│ ● ● ● ●  (4-col grid)       │
│       Powered by Mooko      │
└─────────────────────────────┘
```

- Sections are owner-toggleable (`r.sections`): menu, wifi, feedback, reviews, contact, hours, socials, branches. Hidden section = not rendered, never an empty block.
- Swipe left → menu. Track events via `Tracker` + `data-track` attributes.
- Skeleton mirrors layout (hero, CTA, 2 tiles).

### 9.3 Guest menu — `/b/[slug]/menu`

```
┌─────────────────────────────┐
│ ←  (logo) Restaurant Name   │  sticky header min-h-16
│           Menu · 42 items   │
├─────────────────────────────┤
│ 🔍 Search the menu      ✕   │  h-12
│ (All)(Starters)(Mains)(…) → │  chips, horizontal scroll, lime = active
│ Featured        ━ ─ ─  ‹ ›  │  snap carousel (All only)
│ Starters            8 items │
│ ┌────┐ ┌────┐               │  2 cols phone, 3 cols ≥768
│ │img │ │img │               │
│ │name│ │name│               │
│ │PKR │ │PKR │               │
│ └────┘ └────┘               │
│ Prices in PKR. Ask staff…   │
└─────────────────────────────┘
```

- Search: client-side, accent/case-insensitive, matches name + description + category; Esc clears; `aria-live` results. Hydration-safe (adopts text typed before JS).
- Tap card → `ItemSheet`. No cart, no ordering.
- States: empty menu ("Menu coming soon"), empty category, no results, sold out.

### 9.4 Guest feedback — `/feedback/[restaurantSlug]` (and sheet)

Headline "How was your visit?" → 5-star overall rating (words per rating) → highlight chips
(Food, Service, Vibe, Space) → optional message (2000 max) → optional photo → name + phone
(grouped field card) → Turnstile + honeypot → lime **Send feedback** → privacy line "Your
feedback is private and goes directly to the restaurant." Success screen only after server
success. Google review link offered to **everyone**, before and after, regardless of rating
(no review gating).

### 9.5 Dashboard pages

| Route | Layout |
|---|---|
| `/dashboard` (Home) | `flex gap-8`: left column — `HomeHero` (black strip: logo, name + status badge, address, page URL pill with copy / "Finish your profile", 4 stat tiles "Last 7 days" + Full analytics link) → `PlanBanner` (owner; trial ≤3 days, overdue, review, offline) → `SetupCard` (progress, lime "Next step", remaining steps, collapsed done list) → `InstallCard` → Quick actions (2 → 4 cols: Edit menu, QR codes, Feedback w/ count, Edit profile) → 2-col: Latest feedback card + At a glance card. Right: `LivePreview` (≥1280px). `AutoRefresh`. |
| `/dashboard/menu` | Owner/manager: menu editor (summary line, pinned search + category chips, stacked category cards with item rows, Available switches, ⋯ menus, floating Add item on mobile, live preview ≥1280px). Staff: availability board. Full detail: `docs/menu-dashboard.md`. |
| `/dashboard/qr` | `grid lg:grid-cols-5` top area (QR preview + link actions), "Your codes" grid (1 → 2 → 3 cols) of access-point cards, numbered how-to steps (1 → 2 → 4 cols). Copy: "Your QR code always opens your restaurant's Mooko profile." |
| `/dashboard/qr/print` | Table-stand cards (see §17). |
| `/dashboard/feedback` | Inbox: search, status/rating filters, sort, pagination; `FeedbackCard` with ratings, highlights, message, photo, contact, date, mark reviewed. |
| `/dashboard/analytics` | Range picker (7 / 30 / 90 / custom), metric tiles with definitions, charts. Only reliably tracked metrics; no revenue claims. |
| `/dashboard/settings` | Hub: grouped lists "Restaurant" (Profile, Branches, Team, Notifications & region) and "Account" (Subscription & billing — owner only, Your account, Security). `max-w-2xl`. Sub-pages use `SettingsBack`. |
| `/dashboard/profile` | Tabbed/sectioned form: basics, photos, contact, location, hours, Wi-Fi, socials, page sections, Google review; publish. |
| `/dashboard/branches`, `/dashboard/staff` | List + dialogs (add/edit, invite, assign branches); tables become cards on mobile. |
| `/onboarding` | Auth-shell style steps: account → restaurant info → … → dashboard. |

### 9.6 Super Admin pages

Overview metrics; Restaurants list (filters, search `?q=`), create, detail (tabs); Users;
Categories; Plans; Subscriptions; Payments (+ detail review); Payment settings; Brand page;
Inbox; Audit logs. Standard pattern: `PageHeader` → filters row → table (cards on mobile)
→ pagination. Customers page hidden until V2.

---

## 10. Interaction patterns

| Pattern | Where | Rules |
|---|---|---|
| **Bottom sheet** | Guest Wi-Fi, Directions, Feedback, Item details; mobile nav (More) | `side="bottom"`, `rounded-t-3xl`, grab handle `h-1.5 w-12 bg-black/10`, `max-w-lg`, `safe-pb`, one primary action + ghost **Done**. Close button `size-11` hit area. Scrim `bg-black/35 backdrop-blur-[3px]`. |
| **Dialog** | Dashboard create/edit (category, item, branch, invite, access point) | Centred ≥640px; **full-screen sheet on phones** with 44px close. Focus first field on desktop; after failed save focus first invalid field. |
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
- Inputs: `h-9` default; guest/large inputs `h-12 rounded-xl bg-white`. Mobile font ≥16px.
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
- Never promise what we can't do: Wi-Fi sheet says "Copy the password, then join in your Wi-Fi settings" — never "connect automatically".
- Numbers: `Intl.NumberFormat`, dates `en-PK`/`en-GB` in the restaurant's time zone (default `Asia/Karachi`); currency PKR.
- Plurals handled ("1 item" / "2 items").
- Approved key copy: hero "One tap. Everything connected."; feedback "How was your visit?" and "Your feedback is private and goes directly to the restaurant."; QR "Your QR code always opens your restaurant's Mooko profile."
- **Banned words/features in V1 UI:** loyalty, points, stamps, rewards, wallet, membership, terminal, order, checkout, cart, book, reserve.

---

## 14. Accessibility

Target: **WCAG 2.2 AA**.

- **Contrast:** all text ≥ 4.5:1 (muted text token chosen for this); on lime use black; on black use white/60+.
- **Touch targets ≥ 44×44:** `hit-target` utility on small controls; tiles/rows `min-h-11` – `min-h-16`.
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
| `sm` 640 | Guest page becomes a framed card; dialogs stop being full-screen; type steps up |
| `md` 768 | Menu grid 2 → 3 cols; dashboard 2-col card rows |
| `lg` 1024 | Dashboard/admin sidebar replaces header + tab bar; marketing hero 2-col; footer 4-col |
| `xl` 1280 | Live preview panel appears |

**Device rules**
- Mobile-first; **no horizontal overflow at 320px** (`html { overflow-x: clip }` is a safety net, not a fix).
- Safe areas: `safe-px`, `safe-pt`, `safe-pb`, tab bar `pb-[max(0.25rem,env(safe-area-inset-bottom))]`; `viewport-fit=cover`.
- `min-h-dvh` / `h-dvh`, not `vh`.
- No tap highlight; no text selection or iOS callout on buttons; `overscroll-behavior-x: none`.
- Scrollbars hidden on touch, thin on mouse.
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
- [ ] Reduced motion and reduced transparency checked; no idle loops on app screens.
- [ ] Press = dim, not scale.
- [ ] Images sized (no layout shift); above-fold images prioritised.
- [ ] Guest pages readable without JS and without login.
- [ ] Private routes not cached by the service worker.
- [ ] `pnpm typecheck && pnpm lint && pnpm test && pnpm build` green; e2e responsive spec passes.

---

## 19. Known gaps & discrepancies

| Item | Status |
|---|---|
| `CLAUDE.md` lists muted text `#70756D` and border `#E8EAE5`; code uses `#6B7066` and `#E7E9E2`; `UI_UX_SPEC.md` says `#777C73` / `#E7E9E2`. | **Code is source of truth** (`#6B7066` passes AA). Consider aligning `CLAUDE.md`. |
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
| Owner UI spec / gap analysis | `docs/UI_UX_SPEC.md`, `docs/UI_UX_GAP_ANALYSIS.md` |
| Menu dashboard detail | `docs/menu-dashboard.md` |
| UX guidance skills | `.claude/skills/ui-ux-pro-max`, `.claude/skills/apple-design` |
