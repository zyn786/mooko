# Design system

How Mooko looks, as built in the local build (branch `v2-milestones`, 2026-12-18). Values come from
the code (file and line) and from computed styles measured in Chromium on the local production
build with every V2 flag on.

**Measured on:** 24 pages across the public site, guest pages, member pages, the counter console
and the owner dashboard (`/`, `/pricing`, `/install`, `/register`, `/login`, `/privacy`,
`/b/cafe-praha`, `/b/cafe-praha/menu`, `/feedback/cafe-praha`, `/o/<table code>`, `/me`,
`/me/card/cafe-praha`, `/staff` signed in, and 11 dashboard pages), at 390 px and 1440 px. Super
Admin pages were not rendered (two-factor is off locally); their styles come from the same
components and tokens.

## Sources

| What | Where |
|---|---|
| Tokens (Tailwind v4 `@theme inline`, `:root` variables) | `src/app/globals.css:9-139` |
| Control sizes (buttons, inputs) | `src/app/globals.css:141-205` (`@layer components`) |
| Base rules (headings, inputs, scrollbars, tap highlight) | `src/app/globals.css:207-329` |
| Utilities, keyframes, motion | `src/app/globals.css:331-589` |
| Guest scan intro and menu card animation | `src/app/globals.css:591-651` |
| Fonts | `src/app/layout.tsx:10-25` |
| Marketing look (one-page site) | `src/components/marketing/editorial.css` (1,452 lines) |
| Hero phone animation | `src/components/marketing/hero-phone.css` (590 lines) |
| Page transition overlay | `src/components/page-transition.css` (88 lines) |
| Swipe-to-dismiss sheets | `src/app/sheet-mobile.css` (40 lines) |
| Design references | `docs/DESIGN_BASE.md`, `docs/DESIGN_SYSTEM.md`, `docs/UI_REFINEMENT.md` |

The stack is Tailwind CSS v4 (`@import "tailwindcss"`), `tw-animate-css` and `shadcn/tailwind.css`
(`globals.css:1-3`). There is no `tailwind.config`; every token is a CSS variable.

## Colour

The comment at `globals.css:7` says "Mooko V1 is light-only". Brand colours are fixed hex values in
`@theme inline`; the semantic colours point at `:root` variables.

### Brand and semantic tokens

| Token | Value | Line in `globals.css` | Uses | Most-used in |
|---|---|---|---|---|
| `--color-brand-black` | `#111111` | 16 | 397 | src/features/menu/components/menu-editor.tsx (24); src/components/marketing/home.tsx (21); src/features/menu/components/item-dialog.tsx (19) |
| `--color-brand-lime` | `#c7f36b` | 17 | 265 | src/components/marketing/home.tsx (14); src/app/dashboard/qr/page.tsx (13); src/components/marketing/hero-phone.tsx (13) |
| `--color-brand-lime-strong` | `#b4e34f` | 18 | 29 | src/features/restaurants/components/publish-card.tsx (4); src/features/analytics/components/stat-tile.tsx (2); src/features/restaurants/components/save-bar.tsx (2) |
| `--color-surface` | `var(--surface)` | 19 | 2 | src/app/b/[slug]/page.tsx (2) |
| `--color-ring` | `var(--ring)` | 21 | 76 | src/features/menu/components/menu-editor.tsx (7); src/features/menu/components/item-dialog.tsx (5); src/app/b/mooko/page.tsx (4) |
| `--color-input` | `var(--input)` | 22 | 23 | src/components/ui/button.tsx (3); src/components/ui/select.tsx (3); src/components/ui/checkbox.tsx (2) |
| `--color-border` | `var(--border)` | 23 | 18 | src/features/menu/components/public/menu-browser.tsx (3); src/app/globals.css (3); src/components/dashboard/dashboard-chrome.tsx (2) |
| `--color-destructive` | `var(--destructive)` | 24 | 114 | src/features/feedback/components/feedback-form.tsx (11); src/components/ui/badge.tsx (8); src/components/ui/button.tsx (8) |
| `--color-success` | `var(--success)` | 25 | 8 | src/app/dashboard/page.tsx (2); src/features/public-page/components/wifi-button.tsx (2); src/app/b/mooko/page.tsx (1) |
| `--color-success-container` | `var(--success-container)` | 26 | 0 | – |
| `--color-warning` | `var(--warning)` | 27 | 3 | src/app/dashboard/page.tsx (1); src/components/dashboard/top-bar.tsx (1); src/features/menu-import/components/menu-scan-dialog.tsx (1) |
| `--color-warning-container` | `var(--warning-container)` | 28 | 0 | – |
| `--color-destructive-container` | `var(--destructive-container)` | 29 | 0 | – |
| `--color-surface-soft` | `var(--muted)` | 30 | 0 | – |
| `--color-accent-tint` | `#faffe5` | 31 | 0 | – |
| `--color-accent-foreground` | `var(--accent-foreground)` | 32 | 10 | src/components/ui/dropdown-menu.tsx (5); src/components/ui/badge.tsx (2); src/components/ui/button.tsx (2) |
| `--color-accent` | `var(--accent)` | 33 | 12 | src/components/ui/dropdown-menu.tsx (5); src/components/ui/button.tsx (3); src/components/ui/badge.tsx (2) |
| `--color-muted-foreground` | `var(--muted-foreground)` | 34 | 640 | src/features/menu/components/menu-editor.tsx (22); src/app/super-admin/restaurants/page.tsx (19); src/features/menu/components/public/menu-browser.tsx (19) |
| `--color-muted` | `var(--muted)` | 35 | 204 | src/features/menu/components/public/menu-browser.tsx (15); src/features/menu/components/menu-editor.tsx (11); src/app/super-admin/restaurants/page.tsx (10) |
| `--color-secondary-foreground` | `var(--secondary-foreground)` | 36 | 2 | src/components/ui/badge.tsx (1); src/components/ui/button.tsx (1) |
| `--color-secondary` | `var(--secondary)` | 37 | 4 | src/components/ui/badge.tsx (2); src/components/ui/button.tsx (2) |
| `--color-primary-foreground` | `var(--primary-foreground)` | 38 | 5 | src/components/ui/badge.tsx (1); src/components/ui/button.tsx (1); src/components/ui/checkbox.tsx (1) |
| `--color-primary` | `var(--primary)` | 39 | 11 | src/components/ui/badge.tsx (3); src/components/ui/button.tsx (3); src/components/ui/checkbox.tsx (3) |
| `--color-popover-foreground` | `var(--popover-foreground)` | 40 | 3 | src/components/ui/dropdown-menu.tsx (2); src/components/ui/select.tsx (1) |
| `--color-popover` | `var(--popover)` | 41 | 3 | src/components/ui/dropdown-menu.tsx (2); src/components/ui/select.tsx (1) |
| `--color-card-foreground` | `var(--card-foreground)` | 42 | 1 | src/components/ui/card.tsx (1) |
| `--color-card` | `var(--card)` | 43 | 2 | src/app/super-admin/page.tsx (1); src/components/ui/card.tsx (1) |
| `--color-chart-1` | `var(--chart-1)` | 44 | 0 | – |
| `--color-chart-2` | `var(--chart-2)` | 45 | 0 | – |
| `--color-chart-3` | `var(--chart-3)` | 46 | 0 | – |
| `--color-chart-4` | `var(--chart-4)` | 47 | 0 | – |
| `--color-chart-5` | `var(--chart-5)` | 48 | 0 | – |
| `--color-sidebar` | `var(--sidebar)` | 49 | 1 | src/components/dashboard/dashboard-chrome.tsx (1) |
| `--color-sidebar-foreground` | `var(--sidebar-foreground)` | 50 | 0 | – |
| `--color-sidebar-primary` | `var(--sidebar-primary)` | 51 | 0 | – |
| `--color-sidebar-primary-foreground` | `var(--sidebar-primary-foreground)` | 52 | 0 | – |
| `--color-sidebar-accent` | `var(--sidebar-accent)` | 53 | 1 | src/components/dashboard/nav-links.tsx (1) |
| `--color-sidebar-accent-foreground` | `var(--sidebar-accent-foreground)` | 54 | 0 | – |
| `--color-sidebar-border` | `var(--sidebar-border)` | 55 | 0 | – |
| `--color-sidebar-ring` | `var(--sidebar-ring)` | 56 | 0 | – |

### Values behind the semantic tokens (`:root`)

| Token | Value | Line in `globals.css` | Uses | Most-used in |
|---|---|---|---|---|
| `--radius` | `0.625rem` | 80 | 2 | src/components/ui/sonner.tsx (1); src/app/globals.css (1) |
| `--background` | `#f7f7f5` | 84 | 1 | src/app/globals.css (1) |
| `--surface` | `#f6f6f2` | 86 | 1 | src/app/globals.css (1) |
| `--foreground` | `#111111` | 87 | 1 | src/app/globals.css (1) |
| `--card` | `#ffffff` | 88 | 1 | src/app/globals.css (1) |
| `--card-foreground` | `#111111` | 89 | 1 | src/app/globals.css (1) |
| `--popover` | `#ffffff` | 90 | 2 | src/components/ui/sonner.tsx (1); src/app/globals.css (1) |
| `--popover-foreground` | `#111111` | 91 | 2 | src/components/ui/sonner.tsx (1); src/app/globals.css (1) |
| `--primary` | `#111111` | 92 | 1 | src/app/globals.css (1) |
| `--primary-foreground` | `#ffffff` | 93 | 1 | src/app/globals.css (1) |
| `--secondary` | `#f0f0ed` | 94 | 1 | src/app/globals.css (1) |
| `--secondary-foreground` | `#111111` | 95 | 1 | src/app/globals.css (1) |
| `--muted` | `#f0f0ed` | 96 | 2 | src/app/globals.css (2) |
| `--muted-foreground` | `#6b6b6b` | 97 | 1 | src/app/globals.css (1) |
| `--accent` | `#c7f36b` | 98 | 1 | src/app/globals.css (1) |
| `--accent-foreground` | `#111111` | 99 | 1 | src/app/globals.css (1) |
| `--destructive` | `#dc2626` | 100 | 1 | src/app/globals.css (1) |
| `--destructive-container` | `#fee2e2` | 101 | 1 | src/app/globals.css (1) |
| `--success` | `#15803d` | 102 | 1 | src/app/globals.css (1) |
| `--success-container` | `#dcfce7` | 103 | 1 | src/app/globals.css (1) |
| `--warning` | `#b45309` | 104 | 1 | src/app/globals.css (1) |
| `--warning-container` | `#fef3c7` | 105 | 1 | src/app/globals.css (1) |
| `--border` | `#e7e7e3` | 106 | 2 | src/components/ui/sonner.tsx (1); src/app/globals.css (1) |
| `--input` | `#d4d4ce` | 107 | 1 | src/app/globals.css (1) |
| `--ring` | `#111111` | 108 | 1 | src/app/globals.css (1) |
| `--chart-1` | `#111111` | 110 | 1 | src/app/globals.css (1) |
| `--chart-2` | `#9fd13f` | 111 | 1 | src/app/globals.css (1) |
| `--chart-3` | `#6b6b6b` | 112 | 1 | src/app/globals.css (1) |
| `--chart-4` | `#c7f36b` | 113 | 1 | src/app/globals.css (1) |
| `--chart-5` | `#b9bdb4` | 114 | 1 | src/app/globals.css (1) |
| `--sidebar` | `#ffffff` | 116 | 1 | src/app/globals.css (1) |
| `--sidebar-foreground` | `#111111` | 117 | 1 | src/app/globals.css (1) |
| `--sidebar-primary` | `#111111` | 118 | 1 | src/app/globals.css (1) |
| `--sidebar-primary-foreground` | `#ffffff` | 119 | 1 | src/app/globals.css (1) |
| `--sidebar-accent` | `#f0f0ed` | 120 | 1 | src/app/globals.css (1) |
| `--sidebar-accent-foreground` | `#111111` | 121 | 1 | src/app/globals.css (1) |
| `--sidebar-border` | `#e7e7e3` | 122 | 1 | src/app/globals.css (1) |
| `--sidebar-ring` | `#111111` | 123 | 1 | src/app/globals.css (1) |

### Other variables in `globals.css`

| Variable | Value | Where (line, selector) | Uses |
|---|---|---|---|
| `--color-background` | `var(--background)` | 10, `@theme inline` | 46 |
| `--color-foreground` | `var(--foreground)` | 11, `@theme inline` | 120 |
| `--font-sans` | `var(--font-inter), ui-sans-serif, system-ui, sans-serif` | 12, `@theme inline` | 1 |
| `--font-heading` | `var(--font-jakarta), var(--font-inter), ui-sans-serif, system-ui, sans-serif` | 13, `@theme inline` | 198 |
| `--font-mono` | `var(--font-jetbrains), ui-monospace, SFMono-Regular, Menlo, monospace` | 14, `@theme inline` | 29 |
| `--text-xs` | `0.8125rem` | 134, `:root` | 270 |
| `--text-xs--line-height` | `1.125rem` | 135, `:root` | 0 |
| `--text-sm` | `0.9375rem` | 136, `:root` | 487 |
| `--text-sm--line-height` | `1.375rem` | 137, `:root` | 0 |
| `--btn-h` | `1.5rem` | 152, `[data-slot="button"][data-size="xs"]` | 2 |
| `--btn-h` | `2rem` | 157, `[data-slot="button"][data-size="sm"]` | 2 |
| `--btn-h` | `2.75rem` | 160, `[data-slot="button"][data-size="lg"]` | 2 |
| `--btn-h` | `1.5rem` | 166, `[data-slot="button"][data-size="icon-xs"]` | 2 |
| `--btn-h` | `2rem` | 169, `[data-slot="button"][data-size="icon-sm"]` | 2 |
| `--btn-h` | `2.5rem` | 172, `[data-slot="button"][data-size="icon-lg"]` | 2 |
| `--btn-h` | `2.75rem` | 181, `[data-slot="button"]` | 2 |
| `--btn-h` | `2.5rem` | 190, `[data-slot="button"][data-size="icon-sm"]` | 2 |
| `--btn-h` | `3rem` | 195, `[data-slot="button"][data-size="lg"]` | 2 |
| `--btn-h` | `2.75rem` | 198, `[data-slot="button"][data-size="icon-lg"]` | 2 |
| `--tw-enter-translate-x` | `0 !important` | 495, `[data-slot="sheet-content"]` | 0 |
| `--tw-enter-translate-y` | `0 !important` | 496, `[data-slot="sheet-content"]` | 0 |
| `--tw-exit-translate-x` | `0 !important` | 497, `[data-slot="sheet-content"]` | 0 |
| `--tw-exit-translate-y` | `0 !important` | 498, `[data-slot="sheet-content"]` | 0 |
| `--tw-enter-opacity` | `0 !important` | 499, `[data-slot="sheet-content"]` | 0 |
| `--tw-exit-opacity` | `0 !important` | 500, `[data-slot="sheet-content"]` | 0 |
| `--scan-r` | `-8px` | 595, `.scan-intro` | 4 |
| `--scan-r` | `@property`, `<length>`, initial 0px | 592 | scan intro iris radius |

`--color-background`/`--color-foreground` are the page background and text; the `--font-*` aliases
are described under Typography, `--text-*` under Scale, `--btn-h` under Control sizes, and the
`--tw-enter-*`/`--tw-exit-*` overrides make sheets fade instead of slide under reduced motion.

"Uses" counts Tailwind classes that name the token (for example `bg-brand-lime`,
`text-muted-foreground`) plus `var(--token)` references across `src`. A `:root` variable is
mostly used through its `--color-*` alias, so its own count is low.

### Colours as rendered

Text colours (count of visible text elements, all 24 pages):

| Colour | at 390 px |
|---|---|
| #111111 | 711 |
| #6b6b6b | 679 |
| #ffffff | 44 |
| #111111 at 80% | 25 |
| #dc2626 | 13 |
| #ffffff at 60% | 7 |
| #55604a | 6 |
| #c7f36b | 6 |
| #ffffff at 70% | 6 |
| #33401a | 5 |
| #111111 at 70% | 3 |
| #c7f36b at 90% | 3 |
| #111111 at 75% | 3 |
| #ffffff at 75% | 2 |

Background colours (count of visible elements with a non-transparent background):

| Colour | at 390 px |
|---|---|
| #f0f0ed | 371 |
| #ffffff | 278 |
| #111111 | 111 |
| #c7f36b | 78 |
| #f7f7f5 | 55 |
| #e7e7e3 | 17 |
| #e4e7dc | 13 |
| #b4e34f | 6 |
| #f7f7f5 at 96% | 4 |
| #f3f8e4 | 2 |
| #f6f6f2 | 2 |
| #4ade80 | 1 |
| #3fa34d | 1 |

Hard-coded colours outside the tokens (in components, not CSS):

| Value | Where | Note |
|---|---|---|
| `#6b6b6b`, `#e7e7e3`, `#111` | `src/components/marketing/hero-phone.tsx` (17, 10, 2 uses), `home.tsx` (16, 2, 2) | token values written out |
| `#33401a`, `#55604a`, `#f3f8e4` | `home.tsx`, `auth-shell.tsx`; also `--ed-olive`, `--ed-olive-soft`, `--ed-tint` in `editorial.css:14-16` | marketing olive and tint, no app token |
| `#1f1f1f`, `#181818` | `home.tsx` (4), `product-ui.tsx` (1) | near-black, not the brand black |
| `#1da851` | `sticky-cta.tsx`, `mobile-site-menu.tsx` | WhatsApp green |
| `#c6f432`, `#0b0b0b`, `#313030` | `globals.css:598-622` (scan intro) | fallbacks after `var(--color-brand-lime, …)`; the progress track `#313030` is used as is |
| `#9fd13f`, `#d6fa66` | `editorial.css` | lime shades for marketing |
| `#1c1c1c`, `#4ade80` | `hero-phone.css` | phone mock |

### Contrast (measured)

WCAG 2 contrast of each text colour against the nearest opaque background behind it, alpha text
blended first. "Smallest" is the smallest font size seen with that pair.

At 390 px:

| Text on background | Ratio | Text elements | Smallest | WCAG |
|---|---|---|---|---|
| #6b6b6b on #ffffff | 5.33:1 | 579 | 12px | AA |
| #111111 on #ffffff | 18.88:1 | 558 | 12px | AA |
| #111111 on #f7f7f5 | 17.6:1 | 113 | 13px | AA |
| #6b6b6b on #f7f7f5 | 4.97:1 | 82 | 13px | AA |
| #ffffff on #111111 | 18.88:1 | 44 | 12px | AA |
| #111111 on #c7f36b | 14.8:1 | 27 | 13px | AA |
| #6b6b6b on #f0f0ed | 4.67:1 | 16 | 13px | AA |
| #dc2626 on #ffffff | 4.83:1 | 12 | 15px | AA |
| #111111 on #f0f0ed | 16.54:1 | 9 | 13px | AA |
| #55604a on #f3f8e4 | 6.13:1 | 6 | 12px | AA |
| #c7f36b on #111111 | 14.8:1 | 6 | 13px | AA |
| #111111 on #f3f8e4 | 17.41:1 | 3 | 26px | AA |
| #33401a on #c7f36b | 8.71:1 | 3 | 15px | AA |
| #33401a on #f3f8e4 | 10.25:1 | 2 | 15px | AA |

At 1440 px:

| Text on background | Ratio | Text elements | Smallest | WCAG |
|---|---|---|---|---|
| #111111 on #ffffff | 18.88:1 | 595 | 12px | AA |
| #6b6b6b on #ffffff | 5.33:1 | 565 | 11px | AA |
| #111111 on #f7f7f5 | 17.6:1 | 101 | 13px | AA |
| #6b6b6b on #f7f7f5 | 4.97:1 | 91 | 12px | AA |
| #ffffff on #111111 | 18.88:1 | 67 | 12px | AA |
| #111111 on #c7f36b | 14.8:1 | 44 | 12px | AA |
| #c7f36b on #111111 | 14.8:1 | 13 | 12px | AA |
| #111111 on #f0f0ed | 16.54:1 | 13 | 12px | AA |
| #6b6b6b on #f0f0ed | 4.67:1 | 13 | 12px | AA |
| #dc2626 on #ffffff | 4.83:1 | 12 | 16px | AA |
| #33401a on #c7f36b | 8.71:1 | 11 | 13px | AA |
| #111111 on #f3f8e4 | 17.41:1 | 6 | 28px | AA |
| #6b6b6b on #f3f8e4 | 4.91:1 | 3 | 16px | AA |
| #33401a on #f3f8e4 | 10.25:1 | 2 | 15px | AA |

No pair under 4.5:1 was found for normal-size text at either width. The lowest common pair is muted
text `#6b6b6b` on `#f0f0ed` (4.67:1).

## Typography

### Fonts

| Role | Family | Weights loaded | Loading | Fallback stack |
|---|---|---|---|---|
| Body (`font-sans`) | Inter (`--font-inter`) | variable (all) | `next/font/google`, self-hosted at build, `display: swap`, preloaded | `ui-sans-serif, system-ui, sans-serif` (`globals.css:12`) |
| Headings (`font-heading`) | Plus Jakarta Sans (`--font-jakarta`) | 600, 700, 800 | same, preloaded | Inter, then the body stack (`globals.css:13`) |
| Mono (`font-mono`) | JetBrains Mono (`--font-jetbrains`) | 500, 600 | same, `preload: false` (`layout.tsx:11-19`: only the dashboard, admin and the guest Wi-Fi sheet use it) | `ui-monospace, SFMono-Regular, Menlo, monospace` (`globals.css:14`) |

All three use the `latin` subset (`layout.tsx:10-25`). `h1`–`h4` get `font-heading tracking-tight`
by default (`globals.css:317-322`). Rendered text elements by family: Inter 926 / 1088, Plus
Jakarta Sans 590 / 607, JetBrains Mono 3 / 3 (390 / 1440 px).

### Scale

Tailwind's default type scale applies, with one change: below 640 px `text-xs` is 13 px (line
18 px) and `text-sm` is 15 px (line 22 px) (`globals.css:132-139`). The comment there says
"Nothing under 12px; 12px only for count badges". Form controls never go below 16 px on phones
(`globals.css:324-328`: `font-size: max(16px, 1em)` in the base layer; a text class on the field
overrides it).

The 30 most frequent family, size, weight and line-height combinations as rendered (count of text
elements across the 24 pages):

At 390 px:

| Family | Size | Weight | Line height | Count |
|---|---|---|---|---|
| Plus Jakarta Sans | 17px | 600 | 23.375px | 149 |
| Plus Jakarta Sans | 16px | 700 | 24px | 137 |
| Plus Jakarta Sans | 12px | 600 | 18px | 134 |
| Inter | 13px | 400 | 17.875px | 118 |
| Inter | 15px | 400 | 22px | 89 |
| Inter | 13px | 400 | 18px | 87 |
| Inter | 15px | 400 | 22.5px | 70 |
| Inter | 16px | 600 | 24px | 62 |
| Inter | 15px | 500 | 22px | 57 |
| Inter | 12px | 600 | 15px | 55 |
| Inter | 15px | 600 | 22px | 44 |
| Inter | 13px | 500 | 18px | 42 |
| Inter | 15px | 600 | 22.5px | 34 |
| Inter | 12px | 400 | 18px | 32 |
| Inter | 16px | 400 | 24px | 28 |
| Plus Jakarta Sans | 20px | 700 | 28px | 28 |
| Inter | 13px | 400 | 19.5px | 27 |
| Inter | 16px | 400 | 28px | 24 |
| Inter | 14px | 600 | 21px | 21 |
| Plus Jakarta Sans | 24px | 800 | 32px | 21 |
| Inter | 13px | 600 | 22px | 20 |
| Inter | 13px | 600 | 18px | 15 |
| Plus Jakarta Sans | 17px | 700 | 25.5px | 12 |
| Inter | 15px | 400 | 18.75px | 10 |
| Plus Jakarta Sans | 32px | 800 | 35.2px | 9 |
| Inter | 13.5px | 700 | 20.25px | 8 |
| Inter | 15px | 500 | 15px | 8 |
| Plus Jakarta Sans | 18px | 700 | 22.5px | 8 |
| Plus Jakarta Sans | 18px | 600 | 28px | 8 |
| Plus Jakarta Sans | 16px | 600 | 22px | 8 |

At 1440 px:

| Family | Size | Weight | Line height | Count |
|---|---|---|---|---|
| Inter | 14px | 500 | 20px | 159 |
| Plus Jakarta Sans | 14px | 700 | 20px | 142 |
| Inter | 14px | 400 | 20px | 140 |
| Plus Jakarta Sans | 12px | 600 | 17.1429px | 134 |
| Plus Jakarta Sans | 14px | 600 | 19.25px | 113 |
| Inter | 12px | 400 | 19.5px | 110 |
| Inter | 14px | 600 | 20px | 101 |
| Inter | 12px | 400 | 16px | 95 |
| Inter | 15px | 400 | 22.5px | 74 |
| Inter | 16px | 600 | 24px | 64 |
| Plus Jakarta Sans | 16px | 600 | 22px | 46 |
| Inter | 14px | 600 | 21px | 41 |
| Inter | 12px | 500 | 16px | 40 |
| Inter | 12px | 400 | 18px | 32 |
| Inter | 16px | 400 | 24px | 31 |
| Inter | 13px | 400 | 19.5px | 29 |
| Inter | 16px | 400 | 28px | 24 |
| Plus Jakarta Sans | 16px | 700 | 24px | 24 |
| Inter | 14px | 500 | 14px | 19 |
| Inter | 16px | 500 | 24px | 18 |
| Inter | 15px | 600 | 22.5px | 17 |
| Inter | 12px | 600 | 16px | 16 |
| Plus Jakarta Sans | 18px | 700 | 28px | 12 |
| Inter | 14px | 700 | 20px | 12 |
| Plus Jakarta Sans | 14px | 600 | 20px | 10 |
| Plus Jakarta Sans | 16px | 600 | 24px | 10 |
| Plus Jakarta Sans | 30px | 700 | 37.5px | 10 |
| Inter | 14px | 400 | 17.5px | 10 |
| Plus Jakarta Sans | 30px | 800 | 36px | 10 |
| Inter | 15px | 700 | 22.5px | 8 |

Display sizes on the marketing site use `clamp()`: the hero headline `--h1fs` is
`clamp(60px, 9.2vw, 136px)`, `clamp(44px, 13.5vw, 72px)` on phones, capped by viewport height on
short desktop screens (`editorial.css:1360-1413`). Measured: 126 px at 1440 px wide, 52.65 px at
390 px. The guest scan intro name is `clamp(2.25rem, 12vw, 3.5rem)` (`globals.css:612`).

## Spacing

| Rule | Value | Source |
|---|---|---|
| Page side margin | `safe-px`: 20 px, or the safe-area inset if larger | `globals.css:332-335` |
| Bottom safe area | `safe-pb`: 16 px or the inset | `globals.css:336-338` |
| Dashboard content | `max-w-[84rem]` (1,344 px), `pt-6 pb-28` on phones (clears the tab bar), `lg:px-8 lg:pt-8 lg:pb-10` | `src/app/dashboard/layout.tsx:27` |
| Marketing section padding | `--ed-pad` 32 px, 28 px at ≤1024 px, 20 px at ≤640 px | `editorial.css:18-29` |

Most-used spacing classes in components (Tailwind steps are 4 px): `p-4` ×69, `p-6` ×51, `p-3` ×40,
`p-5` ×40; `px-4` ×134, `px-3` ×122; `py-3` ×65; `gap-3` ×267, `gap-2` ×244, `gap-1.5` ×102,
`gap-4` ×99; `space-y-4` ×101; `mt-1` ×57; `mb-6` ×34.

## Radii

| Token | Value | Use (comment at `globals.css:67-69`) |
|---|---|---|
| `--radius-sm` | 0.375rem (6 px) | small |
| `--radius-md` | 0.5rem (8 px) | small |
| `--radius-lg` | `var(--radius)` = 0.625rem (10 px) | default |
| `--radius-xl` | 0.75rem (12 px) | controls (`rounded-xl`) |
| `--radius-2xl` | 1rem (16 px) | cards and tiles (`rounded-2xl`) |
| `--radius-3xl`, `--radius-4xl` | 1.5rem (24 px) | sheets and heroes |
| `rounded-full` | 9999 px | pills, switches, avatars |

Measured border radii (count of visible elements with a non-zero radius):

| Radius | 390 px | 1440 px |
|---|---|---|
| 9999px (rounded-full) | 311 | 352 |
| 12px | 265 | 284 |
| 2px | 168 | 168 |
| 16px | 164 | 266 |
| 8px | 48 | 49 |
| 999px | 38 | 43 |
| 3px | 30 | 30 |
| 10px | 25 | 40 |
| 22px | 16 | 4 |
| 6px | 10 | 10 |
| 4px | 8 | 0 |
| 50% | 7 | 7 |
| 24px | 5 | 9 |
| 44px | 1 | 1 |
| 28px | 0 | 13 |
| 47.296px | 0 | 3 |

The 168 elements at 2 px are the Analytics heatmap cells (7 days × 24 hours,
`rounded-[2px]`); the 30 at 3 px are the bars of the dashboard Home chart (`rounded-t-[3px]`). Other
values (22, 28, 36-47 px) were not traced to an element in this pass.

## Borders and shadows

The brand rule is "borders over shadows" (CLAUDE.md). Every element gets `border-border` by default
(`globals.css:208-210`), so a bare `border` class is a 1 px `#e7e7e3` hairline.

Measured borders (top border, count of elements, 390 px):

| Border | Count |
|---|---|
| 1px solid #e7e7e3 | 240 |
| 1px solid #d4d4ce | 22 |
| 1px dashed #d4d4ce | 15 |
| 1px solid #000000 at 0% | 14 |
| 1px solid #000000 at 8% | 10 |
| 1px solid #111111 | 9 |
| 1px dashed #e7e7e3 | 4 |
| 1px solid #ffffff at 10% | 3 |
| 2px solid #c7f36b | 3 |
| 1px solid #111111 at 10% | 3 |

Measured box shadows (1440 px; Tailwind's empty ring layers shown as written by the browser):

| Box shadow | Count |
|---|---|
| #000000 at 0% 0px 0px 0px 0px, #000000 at 0% 0px 0px 0px 0px, #000000 at 0% 0px 0px 0px 0px, #000000 at 0% 0px 0px 0px 0px, #000000 at 5% 0px 1px 2px 0px | 59 |
| #111111 at 25% 0px 0px 0px 1px | 16 |
| #000000 at 0% 0px 0px 0px 0px, #000000 at 0% 0px 0px 0px 0px, #000000 at 0% 0px 0px 0px 0px, #000000 at 6% 0px 0px 0px 1px, #111111 at 12% 0px 12px 32px -16px | 10 |
| #111111 at 12% 0px 0px 0px 1px inset | 9 |
| #000000 at 0% 0px 0px 0px 0px, #000000 at 0% 0px 0px 0px 0px, #000000 at 0% 0px 0px 0px 0px, #111111 0px 0px 0px 0px, #000000 at 0% 0px 0px 0px 0px | 9 |
| #000000 at 0% 0px 0px 0px 0px, #000000 at 0% 0px 0px 0px 0px, #000000 at 0% 0px 0px 0px 0px, #ffffff at 12% 0px 0px 0px 1px, #000000 at 0% 0px 0px 0px 0px | 8 |
| #111111 0px 0px 0px 1.5px inset | 5 |
| #000000 at 0% 0px 0px 0px 0px, #000000 at 0% 0px 0px 0px 0px, #000000 at 0% 0px 0px 0px 0px, #ffffff at 10% 0px 0px 0px 1px, #000000 at 0% 0px 0px 0px 0px | 5 |

What the shadows are: the shadcn `shadow-xs` on inputs and outline buttons (`0 1px 2px #000 at 5%`,
the most common); 1 px rings drawn as shadows instead of borders (marketing cards in
`editorial.css`, tiles); one soft drop shadow on raised cards (`0 12px 32px -16px #111111 at 12%`);
and the phone mock's drop shadow `0 40px 80px -40px rgb(17 17 17 / 0.45)` (`hero-phone.css`).

## Breakpoints and content widths

Tailwind's default breakpoints, not overridden (no `--breakpoint-*` in `globals.css`): `sm` 640 px,
`md` 768 px, `lg` 1024 px, `xl` 1280 px, `2xl` 1536 px. Uses of each prefix in `src` (.tsx/.ts):
`sm:` 562, `max-sm:` 328, `lg:` 296, `md:` 77, `max-lg:` 43, `xl:` 22, `max-md:` 2, `2xl:` 0. Arbitrary
ones: `max-[340px]`, `max-[360px]`, `max-[374px]`, `min-[360px]`, `max-[400px]`, `max-[419px]`,
`max-[860px]` (2), `min-[1180px]` (3), `min-[1200px]`.

The two breakpoints that change the app's structure:

| Width | What changes | Source |
|---|---|---|
| < 640 px | phone type scale (13/15 px) | `globals.css:132` |
| < 1024 px | 44 px buttons, 48 px fields, 16 px control text; dashboard sticky header and bottom tab bar | `globals.css:179`, `:584` |

Marketing CSS has its own media queries: `max-width` 1024, 900, 860, 760, 640, 380 and 360 px,
`min-width` 641 and 861 px, and height queries 860, 800 and 760 px for short desktop screens
(`editorial.css`).

Content widths most used: `max-w-xl` (576 px) ×25, `max-w-sm` ×14, `max-w-3xl` ×12, `max-w-md` ×11,
`max-w-2xl` ×10, `max-w-lg` ×9, `max-w-6xl` ×9, `max-w-5xl` ×7; dashboard `max-w-[84rem]`.

## Layers (z-index)

| Layer | z-index | Where |
|---|---|---|
| Behind content | −1 | `.ed-glow` (`editorial.css`); −10 measured on 3 absolutely placed decorations |
| Raised in flow | 10 (`z-10`, 30 uses) | content over decorations; sticky save bars (`save-bar.tsx:16`, `brand-page-editor.tsx:400`) |
| Sticky bars | 20 | counter tabs (`app/staff/counter-tabs.tsx:34`), menu toolbar (`menu-toolbar.tsx:79`), item dialog header and footer (`item-dialog.tsx:635, 1021`), guest menu category bar (`menu-browser.tsx:414`) |
| Sticky headers | 30 | dashboard top bar (`top-bar.tsx:48`), dashboard chrome (`dashboard-chrome.tsx:68`), Super Admin top bar (`super-admin/layout.tsx:128`), guest menu header (`menu-browser.tsx:149`) |
| Fixed bars | 30 / 40 | dashboard phone tab bar 30 (`tab-bar.tsx:83`); 40: marketing sticky CTA (`sticky-cta.tsx:38`), guest back-to-top (`back-to-top.tsx:32`), table-order bar (`table-order.tsx:151`), guest compact title bar (`compact-title-bar.tsx:31`); the marketing header is sticky at 40 (`site-header.tsx:27`) |
| Overlays | 50 | dialogs, alert dialogs, sheets (`ui/dialog.tsx:44,108`, `ui/alert-dialog.tsx:26,48`, `ui/sheet.tsx:46,206`), the menu editor overlay (`menu-editor.tsx:677`) |
| Page transition | 90 | `page-transition.css` `html[data-pt="load"] .pt` |
| Intros | 100 | guest scan intro `.scan-intro` (`globals.css:596`), home intro `html[data-site-intro="play"]` (`editorial.css`) |
| Phone mock internals | 2-6 | `hero-phone.css` (tap, scrim, sheet, intro, toast) |

Measured on the 24 pages at 390 px: 10 (relative) ×14, 30 (sticky) ×13, 30 (fixed) ×11, 10 (absolute) ×10, 40 (sticky) ×4, 20 (sticky) ×4, -10 (absolute) ×3, 100 (fixed) ×1, -1 (absolute) ×1, 4 (absolute) ×1.

## Icons

One set: `lucide-react`, 123 distinct icons imported across `src` (no other icon library). Most-used
sizes: `size-4` (16 px) ×191, `size-5` (20 px) ×127, `size-3.5` (14 px) ×49, `size-6` (24 px) ×41,
`size-3` (12 px) ×28. Larger `size-8` to `size-16` classes are mostly icon tiles, not icons.

Icons in use: AlertTriangle, Archive, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, AtSign,
BadgeCheck, Banknote, Bell, BellOff, BellRing, BookOpen, Cake, CalendarClock, Camera, CameraOff,
ChartNoAxesColumn, CheckCheck, CheckCircle2, Check, ChevronDown, ChevronLeft, ChevronRight,
ChevronsUpDown, ChevronUp, CircleAlert, CircleCheck, Circle, Clock, Coffee, Compass, Copy, CreditCard,
Delete, Download, Ellipsis, ExternalLink, Eye, EyeOff, FileDown, FileText, Flame, Gauge, Gift, Globe,
GripVertical, House, Image, Info, KeyRound, LayoutGrid, Leaf, Link, Loader2, Lock, LockOpen, LogOut,
Mail, MailWarning, MapPin, Maximize, Megaphone, Menu, MessageCircle, MessageSquareHeart, MessageSquare,
MessageSquareText, Minus, MonitorSmartphone, MoreHorizontal, Navigation, Nfc, OctagonX, PackageOpen,
Pencil, PencilLine, Phone, Plus, Printer, QrCode, ReceiptText, RefreshCw, Repeat, RotateCcw, RotateCw,
Router, ScanLine, ScanText, Search, SearchX, Send, Share2, ShieldAlert, ShieldCheck, ShoppingBag,
SlidersHorizontal, Smartphone, Sparkles, Stamp, Star, Store, Table, Timer, Trash2, TriangleAlert,
Trophy, Upload, User, UserPlus, UserRoundCheck, UserRound, Users, UsersRound, Utensils, Volume2,
VolumeX, WalletCards, Wifi, WifiOff, X, Zap (each imported with the `Icon` suffix). The brand mark
is an image (`src/components/brand/logo.tsx`, alt "Mooko").

## Motion

### Easings and durations (`globals.css:58-65`)

| Token | Curve | Use |
|---|---|---|
| `--ease-enter`, `--ease-ios` | `cubic-bezier(0.2, 0, 0, 1)` | surfaces enter in 220 ms; `--ease-ios` is the same curve |
| `--ease-exit` | `cubic-bezier(0.3, 0, 1, 1)` | surfaces leave in 150 ms |
| `--ease-sheet` | `cubic-bezier(0.32, 0.72, 0, 1)` | bottom sheets, 420 ms in / 300 ms out, and the snap-back after a swipe |
| state changes | 120 ms ease-out | `pressable` (`globals.css:552-561`) |
| `--ed-ease` (marketing) | `cubic-bezier(0.22, 1, 0.36, 1)` | `editorial.css:10` |
| `--hp-ease` (phone mock) | `cubic-bezier(0.22, 1, 0.36, 1)`; loop `--hp-loop` 16 s | `hero-phone.css:18-19` |

### Animations

| Utility | Animation | Source |
|---|---|---|
| `rise` | opacity 0.3→1 and 14 px up, 620 ms, step `--i` × 70 ms | `globals.css:342-351, 400-403` |
| `settle` | scale 1.08→1, 1,400 ms (cover photo) | `:352-359, 405-407` |
| `pop` | scale 0.8→1.04→1 with fade, 480 ms | `:360-372, 409-412` |
| `push-in` | slide in from the right, 460 ms, in-app navigation only (`:root[data-navigated]`) | `:383-398` |
| `reveal` | 14 px rise as it scrolls into view (scroll-driven, no fade) | `:416-430` |
| `reveal-once` | marketing 12 px fade-up once, 500 ms (set by RevealOnce) | `:433-443` |
| `signal` | NFC waves pulse, 2.4 s, infinite | `:445-459` |
| scan intro | "Welcome to <name>", letters rise, lime line, iris reveal (0.75 s); 7 s failsafe | `:591-639` |
| menu card | one lime sheen sweep (1.4 s, after the intro), greeting fade-in | `:641-651` |
| `<details>` | height animates 320 ms where `interpolate-size` is supported | `:506-525` |

Keyframes by file: `globals.css`: `rise` (342), `settle` (352), `pop` (360), `menu-bar-line` (373), `menu-bar-search-in` (378), `push-in` (383), `reveal-in` (416), `signal` (445), `si-fade` (629), `si-up` (630), `si-letter` (631), `si-draw` (632), `si-bar` (633), `si-bar-done` (634), `scan-leave` (635), `scan-iris` (636), `scan-gone` (637), `scan-failsafe` (638), `sheenSweep` (643), `mh-in` (650). `editorial.css`:
`ed-mask-up` (327), `ed-draw` (335), `ed-up` (343), `ed-nfc-emit` (404), `ed-nfc-pulse` (415), `ed-wipe` (508), `ed-intro-off` (516), `ed-intro-rise` (521), `ed-intro-fade` (529), `ed-intro-out` (539), `ed-intro-bar` (545), `ed-marquee` (608), `ed-ping` (971). `hero-phone.css`: `hp-intro` (288), `hp-intro-in` (313), `hp-intro-in-name` (330), `hp-intro-in-line` (342), `hp-line` (355), `hp-card-in` (366), `hp-letter` (378), `hp-rise` (390), `hp-cover` (402), `hp-tap-wifi` (412), `hp-flash` (432), `hp-scrim` (445), `hp-sheet` (459), `hp-press-copy` (473), `hp-toast` (486), `hp-tap-menu` (503), `hp-press-menu` (523), `hp-profile` (536), `hp-menu` (550), `hp-scroll` (565), `hp-ping` (579).
`page-transition.css`: `pt-rise` (55), `pt-lift` (63), `pt-trace` (72), `pt-enter` (80).

### Reduced motion and transparency

- `prefers-reduced-motion: reduce` turns off `push-in`, `rise`, `settle`, `pop`, `reveal`,
  `signal` (`globals.css:484-492`), the scan intro (`:639`), the menu-card sheen and greeting
  (`:646, :651`), the `<details>` height animation (`:520-524`), the guest menu bar animations
  (`:272-280`) and smooth scrolling (`:281-285`, only on with `no-preference`). Sheets fade instead
  of sliding (`:493-501`). Marketing and phone-mock animations are wrapped in
  `prefers-reduced-motion` queries in `editorial.css` and `hero-phone.css`.
- `prefers-reduced-transparency: reduce` has one rule in `editorial.css`. There is no backdrop blur
  anywhere (`globals.css:503`).
- Looping animations pause when scrolled out of view (`[data-offscreen]`, `globals.css:476-483`).

## Utilities (`@utility` in `globals.css`)

| Utility | What it does | Line |
|---|---|---|
| `safe-px`, `safe-pb`, `safe-pt` | page margins / safe-area padding | 332, 336, 578 |
| `hit-target` | invisible `::after` of at least 44 × 44 px centred on the element; needs `relative`; has no effect on `<input>` (no `::after`) | 539-549 |
| `pressable` | dims to 72 % opacity while pressed, 120 ms fade back | 552-561 |
| `no-scrollbar` | hides the scrollbar of a horizontal scroller | 528-533 |
| `cv-auto` | `content-visibility: auto`, 900 px placeholder height | 462-465 |
| `bg-dots`, `bg-dots-white` | faint dot pattern backgrounds | 467-474 |
| `rise`, `settle`, `pop`, `push-in`, `reveal`, `signal` | motion (above) | 394-459 |

Other global rules: busy buttons keep their width, with the spinner centred over a hidden label
(`globals.css:562-577`); scrollbars are hidden on touch devices and thin on mouse devices
(`:294-308`); buttons, links and summaries get `touch-action: manipulation` and no tap highlight
(`:212-219`); text in buttons cannot be selected (`:310-316`); the dashboard on < 1024 px sets
`scroll-padding` to clear its sticky header (3.25 rem) and tab bar (`:584-589`).

## Control sizes (`@layer components`, `globals.css:145-205`)

| Control | Desktop (≥ 1024 px) | Phones and tablets (< 1024 px) |
|---|---|---|
| Button default | 36 px high, 14 px / 20 px | 44 px, 16 px / 24 px |
| Button `sm` | 32 px | 40 px, 15 px |
| Button `xs` | 24 px, 12 px | 40 px, 15 px |
| Button `lg` | 44 px | 48 px |
| Icon button | 36 px square (`icon-sm` 32, `icon-xs` 24, `icon-lg` 40) | 44 px (`icon-sm`/`icon-xs` 40, `icon-lg` 44) |
| Input (`[data-slot=input]`) | 36 px, 14 px | 48 px, 16 px |

These live in the components layer, so a size or text class passed by a caller wins. Measured: see
`02-components.md` (Button, Input, Switch and the other primitives).

## Focus

Measured on `/login` at 1440 px after pressing Tab (styles read 350 ms after focus, once transitions
finish):

| Element | Focus look |
|---|---|
| Links | outline 2 px solid `#111111`, offset 2 px |
| Button (`data-slot=button`) | border `#111111` and a 3 px ring `#111111` at 50 % (box-shadow) |
| Text field (`data-slot=input`) | border `#111111`, 3 px ring `#111111` at 50 %, plus a 4 px lime glow `rgba(199,243,107,0.4)` on this page |
| Default for anything else | `outline-ring/50` (`globals.css:209`) |

## Print

Only the owner print pages use print styles: `print:` classes in
`src/app/dashboard/qr/print/page.tsx` (5), and the dashboard chrome hides itself
(`dashboard-chrome.tsx` 2, `tab-bar.tsx` 1, `top-bar.tsx` 1, `dashboard/layout.tsx` 1: `print:max-w-none
print:p-0`). There is no `@media print` block in the CSS files. Printed output is documented with
the print pages (Step 8).

## Dark mode

None is intended: `globals.css:7` "Mooko V1 is light-only" and `:root` sets `color-scheme: light`
(`:125`). Nothing adds a `dark` class. But 15 `dark:` classes remain in the shadcn primitives
(`badge.tsx`, `button.tsx`, `checkbox.tsx`, `dropdown-menu.tsx`, `input.tsx`, `select.tsx`,
`switch.tsx`, `textarea.tsx`), and neither `globals.css` nor `shadcn/tailwind.css` redefines the
`dark` variant, so Tailwind v4 applies them under `prefers-color-scheme: dark`. See Known issues.

## Plain CSS files

| File | Lines | What it styles |
|---|---|---|
| `src/app/globals.css` | 651 | tokens, base, utilities, motion, scan intro, menu card |
| `src/app/sheet-mobile.css` | 40 | swipe-to-dismiss bottom sheets (`src/lib/sheet-mobile.ts`); one reduced-motion rule |
| `src/components/marketing/editorial.css` | 1,452 | the one-page marketing site under `.ed`: own variables (`--ed-ink`, `--ed-muted`, `--ed-lime`, `--ed-tint`, `--ed-olive`, `--ed-olive-soft`, `--ed-line`, `--ed-pad`, `--intro`, `--h1fs`), the first-visit intro, plans grid, marquee |
| `src/components/marketing/hero-phone.css` | 590 | the animated phone in the home hero (16 s loop, 21 keyframes) |
| `src/components/page-transition.css` | 88 | the brand overlay shown on full page loads (`html[data-pt="load"]`, z-index 90) |

## Known issues

- **Half dark mode.** With the phone or computer set to dark mode, the shadcn `dark:` classes switch
  on while the page stays light. Measured with `colorScheme: "dark"`: text fields, text areas,
  selects and outline buttons turn from white to `#d4d4ce` at 30 % (a grey tint), and outline
  buttons' border turns `#d4d4ce` (on `/login` and `/dashboard/profile`, 390 px).
- **Colour fallbacks that differ from the brand.** The scan intro writes
  `var(--color-brand-lime, #C6F432)` and `var(--color-brand-black, #0B0B0B)`; the tokens are
  `#c7f36b` and `#111111`, so the fallbacks never show while the tokens load, but the files disagree.
  Its progress track `#313030` has no token.
- **Near-blacks outside the token.** `#1f1f1f` (`home.tsx`) and `#181818` (`product-ui.tsx`) sit beside
  the brand `#111111`.
- **Marketing colours duplicated.** `editorial.css` redeclares the brand values as `--ed-*`
  variables, and `home.tsx`/`hero-phone.tsx` write hex values inline (`#6b6b6b` 33 times).
- **Greens outside the tokens.** `#4ade80` (hero phone mock) and `#3fa34d` (the marketing "live"
  pulse dot, `home.tsx:136`, `contact-sheet.tsx:46`) sit beside the `--success` token `#15803d`.
