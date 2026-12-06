---
name: "MOOKO — Effortless Hospitality Design System"
description: "Minimal, high-contrast hospitality SaaS and mobile web design system built on crisp neutrals, deep obsidian black, and electric lime accents."
---

> **Status (owner decision 2026-12-06):** this is Mooko's **base design**. It wins over
> `docs/UI_REFINEMENT.md` and `docs/DESIGN_SYSTEM.md` where they disagree.
> Loyalty items below (Loyalty Wallet, Stamps, staff terminal, stamp-pop, reward badges)
> describe **V2** and must not be built or shown in V1 (see `CLAUDE.md`).

## Overview

MOOKO ("One Tap. Everything Connected.") is an international hospitality technology platform connecting physical dining experiences with instant digital services via QR codes and NFC tags. The design system balances consumer-grade warmth and immediacy (for mobile diners who never download an app) with crisp, high-density operational clarity (for restaurant managers, fast-moving floor staff, and platform administrators).

The visual language is **High-Contrast Minimalism**: generous whitespace, clean 10–16px rounded geometry, subtle hairline borders instead of heavy drop shadows, and a strict monochrome foundation (`#111111` and `#FFFFFF` on `#F7F7F5`) punctuated selectively by **Electric Lime (`#C7F36B`)** for primary actions, active states, and loyalty milestones. The signature interlocking `OO` rings serve as the sole brand motif—used sparingly in loaders, empty states, reward badges, and section dividers.

## Colors

The palette is anchored by Primary Black (`#111111`), Electric Lime (`#C7F36B`), and Pure White (`#FFFFFF`) over warm neutral surfaces (`#F7F7F5` and `#F0F0ED`).

- **Primary (`#111111`):** Strong brand identity, primary headings, high-emphasis buttons, and active navigation indicators.
- **Electric Lime (`#C7F36B`):** Signature MOOKO highlight used for primary CTAs, selected states, loyalty stamp progress, and active badges. Always pair with `#111111` text (`on-accent`), never white or light grey text, and never use lime as small text on white backgrounds.
- **Surfaces:** `#F7F7F5` (`surface`) serves as the main canvas background, `#FFFFFF` (`surface-card`) for elevated cards and sheets, and `#F0F0ED` (`surface-soft`) for secondary containers and input wells.
- **Semantic States:** Red, amber, and green are reserved strictly for error, warning, and success feedback—never for decoration.

```yaml
colors:
  primary: "#111111"
  on-primary: "#FFFFFF"
  accent: "#C7F36B"
  on-accent: "#111111"
  accent-tint: "#FAFFE5"
  on-accent-tint: "#111111"
  surface: "#F7F7F5"
  on-surface: "#111111"
  surface-card: "#FFFFFF"
  on-surface-card: "#111111"
  surface-soft: "#F0F0ED"
  on-surface-soft: "#111111"
  on-surface-muted: "#6B6B6B"
  outline: "#D4D4CE"
  outline-variant: "#E7E7E3"
  success: "#15803D"
  on-success: "#FFFFFF"
  success-container: "#DCFCE7"
  on-success-container: "#14532D"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  error: "#DC2626"
  on-error: "#FFFFFF"
  error-container: "#FEE2E2"
  on-error-container: "#7F1D1D"
```

## Typography

**Plus Jakarta Sans** drives all headings, page titles, and metric callouts with tight tracking and geometric warmth. **Inter** handles all interface copy, menu descriptions, form labels, and table data for crisp legibility on mobile browsers and dense SaaS tables. **JetBrains Mono** is used for Wi-Fi passwords, NFC tag IDs, QR codes, and tabular timestamps.

Use `tabular-nums` on all prices, stamp counts, analytics metrics, and table figures.

```yaml
typography:
  display-lg:        { fontFamily: "Plus Jakarta Sans", fontSize: 40px, fontWeight: 700, lineHeight: 46px, letterSpacing: -0.8px }
  display-lg-mobile: { fontFamily: "Plus Jakarta Sans", fontSize: 28px, fontWeight: 700, lineHeight: 34px, letterSpacing: -0.5px }
  headline-lg:       { fontFamily: "Plus Jakarta Sans", fontSize: 32px, fontWeight: 700, lineHeight: 38px, letterSpacing: -0.6px }
  headline-md:       { fontFamily: "Plus Jakarta Sans", fontSize: 24px, fontWeight: 700, lineHeight: 30px, letterSpacing: -0.4px }
  headline-sm:       { fontFamily: "Plus Jakarta Sans", fontSize: 20px, fontWeight: 600, lineHeight: 26px, letterSpacing: -0.2px }
  title-lg:          { fontFamily: "Plus Jakarta Sans", fontSize: 18px, fontWeight: 600, lineHeight: 24px, letterSpacing: -0.1px }
  title-md:          { fontFamily: "Plus Jakarta Sans", fontSize: 16px, fontWeight: 600, lineHeight: 22px, letterSpacing: 0px }
  title-sm:          { fontFamily: "Inter", fontSize: 14px, fontWeight: 600, lineHeight: 20px, letterSpacing: 0px }
  body-lg:           { fontFamily: "Inter", fontSize: 16px, fontWeight: 400, lineHeight: 24px, letterSpacing: 0px }
  body-md:           { fontFamily: "Inter", fontSize: 14px, fontWeight: 400, lineHeight: 21px, letterSpacing: 0px }
  body-sm:           { fontFamily: "Inter", fontSize: 12px, fontWeight: 400, lineHeight: 18px, letterSpacing: 0px }
  label-lg:          { fontFamily: "Inter", fontSize: 14px, fontWeight: 600, lineHeight: 20px, letterSpacing: 0px }
  label-md:          { fontFamily: "Inter", fontSize: 12px, fontWeight: 600, lineHeight: 16px, letterSpacing: 0.2px }
  label-sm:          { fontFamily: "Inter", fontSize: 11px, fontWeight: 600, lineHeight: 14px, letterSpacing: 0.3px }
  mono-md:           { fontFamily: "JetBrains Mono", fontSize: 14px, fontWeight: 500, lineHeight: 20px, letterSpacing: 0px }
  mono-sm:           { fontFamily: "JetBrains Mono", fontSize: 12px, fontWeight: 500, lineHeight: 16px, letterSpacing: 0px }
```

## Layout & Spacing

MOOKO adapts its grid to each usage environment:
- **Customer Mobile Web (`360px–767px`):** Single-column fluid layout with `20px` horizontal page margins, `12px–16px` card gaps, and generous `44px+` touch targets.
- **Staff Terminal (`360px–1023px`, V2):** Mobile-first and tablet-optimized with oversized `52px+` primary action targets and zero non-essential chrome.
- **Restaurant & Super Admin Dashboards (`1024px+`):** Fixed `256px` left sidebar paired with a fluid main workspace (`max-w-7xl`) and `24px` gutters.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  section: 48px
  page-margin: 20px
```

## Elevation & Depth

Hierarchy relies on **tonal surface contrast and crisp 1px borders (`#E7E7E3`)** rather than heavy drop shadows. Cards sit cleanly in `#FFFFFF` (`surface-card`) over `#F7F7F5` (`surface`) with `1px solid #E7E7E3` borders. Avoid glassmorphism (`backdrop-blur`), heavy multi-layer shadows, and decorative gradients. Floating overlays (modals, drawers, toasts) use a subtle, crisp shadow paired with a `1px` border.

## Shapes

Consistent rounded geometry between `10px` and `16px` unifies mobile cards, dashboard panels, buttons, and form controls. Nested elements step down one radius tier relative to their parent container.

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 20px
  2xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel immediate, crisp, and tactile—like a physical NFC tap. Button presses and state switches resolve in `120ms`; sheets and modals decelerate smoothly in `220ms`. Respect `prefers-reduced-motion` and animate only `transform`, `opacity`, and color.

```yaml
motion:
  state-change:  { duration: 120ms, delay: 0ms, timingFunction: ease-out }
  surface-enter: { duration: 220ms, delay: 0ms, timingFunction: "cubic-bezier(0.2, 0, 0, 1)" }
  surface-exit:  { duration: 150ms, delay: 0ms, timingFunction: "cubic-bezier(0.3, 0, 1, 1)" }
  stamp-pop:     { duration: 280ms, delay: 0ms, timingFunction: "cubic-bezier(0.34, 1.56, 0.64, 1)" } # V2
```

## Voice & Content Strategy

- **Tone:** Effortless, warm, and direct. Write for busy diners and time-pressed hospitality operators—never robotic, never overly cute.
- **Capitalisation:** Sentence case for headings, form labels, and descriptions; concise Title Case or verb-first phrases for primary buttons (`Open Digital Menu`, `Award Stamp`, `Download QR`).
- **Terminology:** Always use *Loyalty Wallet* (not "rewards account"), *Stamp* (not "point" or "credit") — both V2 —, *QR & NFC* (not "smart tags"), and *Private Feedback* (distinct from *Google Reviews*).
- **Do's and Don'ts:**
  - **Do:** Keep customer navigation effortless with zero forced login to browse menus or Wi-Fi.
  - **Do:** Use the interlocking `OO` rings SVG motif selectively in brand headers, empty states, and stamp cards.
  - **Don't:** Introduce food ordering, cart checkouts, delivery tracking, or table reservations.
  - **Don't:** Use electric lime text on white backgrounds or place white text on electric lime backgrounds.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
