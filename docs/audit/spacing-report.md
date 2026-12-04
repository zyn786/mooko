# Spacing, layout & typography report (Phase 3)

Branch `production-readiness`. Scope: every public page, the owner dashboard (all roles) and
Super Admin, at 320 / 360 / 390 / 768 / 1280 px, 200 % browser zoom and 200 % text size.

## 1. Tokens

### Spacing scale
Tailwind steps only: `1`=4px · `2`=8px · `3`=12px · `4`=16px · `6`=24px · `8`=32px · `12`=48px · `16`=64px.
Allowed extras: `0.5`=2px (optical nudges), `1.5`=6px (label↔helper), `5`=20px (card / button padding).

Codemod: **130** off-scale paddings/margins/gaps moved onto the scale
(`2.5→3`, `3.5→4`, `7/9→8`, `10/11/14→12`, `20/24→16`; sticky `top-*` offsets untouched).

### Type scale (`src/app/globals.css`, `@theme inline`)
| Token | Size (clamp) | Line height | Tracking |
|---|---|---|---|
| `text-h1` | 28 → 44px `clamp(1.75rem, 1.2rem + 2vw, 2.75rem)` | 1.1 | −0.025em |
| `text-h2` | 22 → 30px `clamp(1.375rem, 1.15rem + 1vw, 1.875rem)` | 1.2 | −0.02em |
| `text-h3` | 18 → 22px `clamp(1.125rem, 1.05rem + 0.35vw, 1.375rem)` | 1.3 | −0.01em |
| body | 16px | 1.5 | — |

- All sized `h1`–`h3` moved onto these tokens (codemod over 33 files); label-style headings (12–14px) kept.
- 78 sub-12px texts (`text-[0.5–0.6875rem]`) → `text-xs` (12px). Sweep: **0 texts under 12px** anywhere.
- Form controls 16px (Input, Textarea, Select trigger and items, admin search, slug field): no iOS zoom-on-focus. Sweep: **0 controls under 16px**.
- Guest menu rows: name 16px semibold, description 14px, price 16px bold tabular; 16px row padding, 12px photo gap.
- Tables use tabular numbers; headings `text-wrap: balance` + `overflow-wrap: anywhere`; paragraphs, list items, labels `overflow-wrap: break-word`.
- Urdu / RTL: Noto Sans Arabic (Arabic subset, not preloaded — downloaded only when a page contains Urdu), `unicode-bidi: plaintext` on text blocks, `dir="auto"` on inputs/textareas.

## 2. Layout primitives (`src/components/layout.tsx`)
`Container` (widths: content 1120px · dashboard 1280px · guest 560px · prose 65–75ch · form 560px; page padding 16/24/32px via `safe-px`, never under a notch) · `Section` (32 / 48 / 64px rhythm) · `Stack` (token gaps) · `Grid` (12/16px gaps).
Marketing shell, CTA band, page intro and legal pages use them. Grid cells default to `min-width: 0` (`:where(.grid) > *`), so long content shrinks instead of pushing the page sideways.

## 3. Navigation by breakpoint
| Width | Owner dashboard | Public site |
|---|---|---|
| < 768px | compact top bar + bottom tab bar (Home, Menu, QR & NFC, Feedback, More) | header + full-screen menu, 56px rows |
| 768–1023px | 72px icon rail (labels for screen readers, tooltips) + 64px top bar (branch switcher, account menu) | inline links |
| ≥ 1024px | 240px sidebar + top bar | inline links |

Sticky bars reserve their space: main content bottom padding = tab bar (56px) + safe-area + 32px; profile save bar sits above the tab bar below 768px. Anchors get `scroll-margin-top` for the sticky header. The one `100vh` (offline page) → `100dvh`.

## 4. Live preview panel (dashboard Home, Profile, Menu)
Real 390×844 viewport scaled to fit; pinned at its natural position (96px, no jump); phone height follows the window so phone + QR card always fit (checked 1280×720, 1366×650, 1440×900, 1920×1080). Below 1280px: "Preview" button → bottom sheet. View-only (links inert, navigation snaps back). Auto-reloads after saves, keeping scroll.

## 5. Results
Sweep script checks horizontal overflow, text < 12px, controls < 16px and CLS on 23 routes × 3 roles.

| Mode | Overflow | Text < 12px | Controls < 16px |
|---|---|---|---|
| 360 / 390 (touch) | 0 | 0 | 0 |
| 768 / 1280 | 0 | 0 | 0 |
| 200 % browser zoom (640 CSS px) | 0 | 0 | 0 |
| 200 % text size (390px) | 0 | 0 | 0 |

200 % text fixes: buttons use `min-h` and may wrap (135 call sites `h-*` → `min-h-*`), tab bar labels truncate, star rating and thumbnails capped by viewport, auto-fit grids for stat tiles and guest action tiles, filter chips wrap, page-header actions wrap, admin header wraps, long tokens break.

## 6. Known limits
- Marketing decorative mock-ups (hero phone, feature visuals) are clipped (not scrollable) at 200 % text; they are `aria-hidden` illustrations and get redesigned in Phase 4.
