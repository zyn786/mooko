# Mooko — Phone UI Refinement (Apple feel, readable, user friendly)

> Brief for Claude Code. Applies on top of the Mooko design reference (section numbers
> below, e.g. §3, point at that doc) and `docs/UI_UX_SPEC.md`.
> On phone sizing, spacing and layout this brief wins. Everything else in the design
> reference stays, including the §18 hard rules (no V2 features, light only, honest UI,
> lime sparingly, press = dim, reduced motion respected).

**Before starting:** read `.claude/skills/apple-design` and `.claude/skills/ui-ux-pro-max`.
Where a skill disagrees with a number here, this brief wins. Where a skill adds a rule
this brief doesn't cover, follow the skill.

**Root cause being fixed:** the type scale and control sizes are tuned for desktop density
and reused on phones (15px guest body, 12px hints, 10–11px badges and tab labels, 36px
default buttons and inputs). Desktop (`lg` and up) keeps today's sizes.

---

## Phase 1 — Type scale and control sizes (global)

### 1.1 Phone type scale (below `sm`, 640px)

| Role | Now | New |
|---|---|---|
| Page title (dashboard, auth) | 24px | **32px**, extrabold, `-0.03em`, `leading-[1.1]` (30px at `lg`+) |
| Guest restaurant name | 28px | 28px (unchanged) |
| Section title (menu category, card group) | 16px | **20px** bold |
| Row, card and menu item title | 16px | **17px** semibold |
| Body, guest descriptions | 15px | **16px**, `leading-relaxed` |
| Secondary text | 14px | **15px** |
| Hints, meta, timestamps | 12px | **13px** |
| Eyebrow, group label | 12px uppercase | **13px**, sentence case, semibold, muted |
| Tab bar label | 11px | **12px** semibold |
| Count badges | 10px | **12px**, `min-w-[1.25rem]`, `h-5` |
| Button text | 14px | **16px** (15px for `sm`) |
| Absolute floor | none | **12px**, only for badges, never for a sentence |

Implementation:

1. In `src/app/globals.css`, below 640px, override the Tailwind theme tokens so every
   existing `text-xs` and `text-sm` scales without touching each component:

   ```css
   @media (max-width: 639px) {
     :root {
       --text-xs: 0.8125rem;            /* 13px */
       --text-xs--line-height: 1.125rem;
       --text-sm: 0.9375rem;            /* 15px */
       --text-sm--line-height: 1.375rem;
     }
   }
   ```

   This only works if the tokens come from a plain `@theme` block. If they are inside
   `@theme inline`, do not use it; define semantic utilities instead (`t-footnote`,
   `t-secondary`, `t-body`, `t-headline`, `t-title`, `t-large-title`) and replace usages.
2. Find hard-coded small sizes and fix each one:
   `grep -rnE "text-\[(9|10|11)px\]|text-\[0\.(5|6)[0-9]*rem\]" src`
   Known: tab bar label `text-[min(0.6875rem,15px)]` → `text-[min(0.75rem,15px)]`;
   count badges `text-[10px]`.
3. Eyebrows: remove `uppercase tracking-wide` on phones (keep on `lg`+ if it looks right
   there). Use `text-[0.8125rem] font-semibold text-muted-foreground`.
4. Guest pages: body `text-[0.9375rem]` → `text-base`.

### 1.2 Controls (below `lg`)

| Control | Now | New |
|---|---|---|
| `Button` default | h-9 (36px) | **h-11 (44px)**, text 16px |
| Primary action in a form or sheet | h-9 / h-11 | **h-12 (48px)** |
| `Input`, `Select`, `Textarea` min-height | h-9 | **h-12**, `rounded-xl`, 16px text |
| Button `sm`, `xs`, `icon-sm` | h-8 / h-6 / 32px | **not used on phones**; visual size ≥ 40px |
| List rows | min-h-16 / varies | **min-h-14 (56px)** |
| Chips | min-h-11 | unchanged (44px) |

Use responsive classes (`h-11 lg:h-9`) in `ui/button.tsx` and the input components so
desktop stays compact. Keep the invisible `hit-target` (44×44) as a backstop, not the
design.

### 1.3 Radius (collapse the scale)

Controls **12px** (`rounded-xl`) · cards and tiles **20px** (`rounded-[20px]`) ·
sheets, guest hero and dashboard hero **28px** · pills and chips `rounded-full`.
Replace stray `rounded-2xl`, `rounded-3xl`, `rounded-[2rem]` accordingly. Inner radius ≈
outer minus padding.

---

## Phase 2 — Guest menu (`/b/[slug]/menu`)

### 2.1 List rows on phones, grid from 640px

Below `sm`, each item is a row, not a 2-column card:

```
┌───────────────────────────────────────────┐
│ Chicken Karahi                  ┌───────┐ │
│ Slow-cooked with tomato, green  │ photo │ │  text left, 88×88 thumb right
│ chilli and ginger…              │ 88px  │ │  (thumb omitted when no photo)
│ PKR 1,450                       └───────┘ │
└───────────────────────────────────────────┘
```

- Row: `min-h-24 py-3`, whole row is the tap target (opens `ItemSheet`), `pressable`.
- Name 17px semibold (max 2 lines), description 15px muted (max 2 lines), price 17px bold
  with `tabular-nums` (reuse `PricePill` styling or a plain bold price).
- Thumb `size-[88px] rounded-xl object-cover`. **No photo → no thumb**; do not render an
  empty tile. Row text then takes the full width.
- Sold out: thumb `grayscale`, "Sold out" text label beside the price, name stays readable
  (no opacity on text).
- Rows per category sit in one white `rounded-[20px] border` card with `divide-y`
  (inset separators starting at the text edge).
- Category heading: 20px bold with `8 items` at 13px muted on the right.
- Search results show the category as a 13px label above the name.
- `sm` and up: keep the current grid (`MenuCard`), 2 cols at `sm`, 3 at `md`.

### 2.2 Compact sticky header

Current sticky stack (header 64 + search 48 + chips 44 + gaps) is about 180px. Target
about 110px:

- Header: one **52px** bar. Back button, logo and name, **search icon button** (44px).
- Tapping search expands an inline search field in the header (autofocus, ✕ clears,
  Esc clears, `type="search"`, `enterKeyHint="search"`). Search state persists across
  category changes. Keep `aria-live` result count.
- Only the **category chips** row is sticky below the header (`min-h-12`).
- Featured carousel and "Menu · 42 items" scroll away normally.

Keep: client-side accent-insensitive search, empty states (menu, category, no results),
hydration-safe typed text adoption.

---

## Phase 3 — Guest profile (`/b/[slug]`)

- Keep the structure: hero card, lime **View menu**, quick action tiles, accordions,
  socials, footer.
- Under the restaurant name use **one meta line at 15px**: `★ 4.7 · Café · Open until
  11 pm`. Remove the rating/open badges that overlay the cover edge on phones.
- Quick action tiles (2-up): label **16px semibold**; hint at 13px **only when it carries
  information** (Wi-Fi: network name, Directions: area, hours: "Open until 11 pm").
  Remove purely decorative hints ("Share your thoughts"). Tile `min-h-[6rem]`.
- If the tile count is odd, make the last tile span both columns.
- Accordion rows: title 16px semibold, summary 15px muted, `min-h-14`.
- Bottom sheets (Wi-Fi, Directions, Feedback, Item): row text 16–17px, labels 13px,
  primary button h-12, grab handle unchanged.
- Hide the `CompactTitleBar` on scroll only if it doesn't crowd; keep it 44px tall max.

---

## Phase 4 — Dashboard shell and Home (below `lg`)

### 4.1 Header

Replace the logo + restaurant name bar with an iOS-style bar:

- Left: **restaurant switcher button** (restaurant name truncated + chevron, 44px).
  Single-restaurant accounts: show the name as plain text, no chevron.
- Right: nothing, or a single action when a page defines one.
- The Mooko logo lives in the More sheet and the desktop sidebar only.
- `PageHeader` becomes the **large title** (32px). Optional, last: show the title inline
  in the header once the large title scrolls out of view (IntersectionObserver, 150ms
  fade; reduced motion → no fade).

### 4.2 Tab bar (`tab-bar.tsx`)

- Height 49px + safe area. Icons 24px, labels 12px semibold.
- Active: **filled black icon + black label**. Inactive: outline icon + muted label.
- Remove the lime pill behind the icon. (Trade-off: less lime. Revert only if the
  owner asks.)
- Keep `aria-current="page"`, unread badge (12px, caps at `99+`), More button.

### 4.3 Home order on phones (`/dashboard`)

1. Status + page URL strip (compact `HomeHero`: logo, name, status, URL copy). Stat tiles
   move below.
2. **One** banner/card only, by priority: overdue payment → trial ending → profile setup
   (`SetupCard`) → nothing. Never stack `PlanBanner` + `SetupCard` + `InstallCard`.
3. Quick actions as **2×2** large tiles (Edit menu, QR codes, Feedback, Edit profile).
4. Latest feedback.
5. Last-7-days stats (2×2 tiles, value 24px extrabold, label 13px).
6. At a glance.
- `InstallCard` moves to Settings and `/install` (and shows on Home only when nothing
  else needs attention and it hasn't been dismissed).

---

## Phase 5 — Dialogs, forms, filters, lists

### 5.1 Dialogs become iOS page sheets on phones

Replace the full-screen phone dialog (`ui/dialog.tsx` / dashboard dialogs) with:

- Slides up with a **12px top gap** (previous screen visible), `rounded-t-[28px]`, grab
  handle, scrim `bg-black/35`.
- Header row: **Cancel** (ghost, left) · title (17px semibold, centred) · empty right.
- Scrollable body; **sticky bottom bar** with the full-width primary (h-12) above the
  safe area, with a hairline top border and frosted background.
- Dirty form + swipe-down or Cancel → confirm "Discard changes?".
- ≥ 640px: unchanged centred dialog.

### 5.2 Forms

- Labels 15px medium, hints 13px, errors 14px destructive with icon.
- Phone fields `h-12`; textareas `min-h-28`.
- Short settings-style forms may use inset grouped rows (label left, input right);
  long forms stay stacked.
- Keep: focus first invalid field, request ids, character counter from 80%.

### 5.3 Segmented controls

Use an iOS-style segmented control (`rounded-xl bg-muted p-1`, selected segment white
with soft shadow, `h-10`, 15px semibold, `role="tablist"` or radio group semantics) for
2–4 mutually exclusive options:

- Analytics range: 7 / 30 / 90 / Custom
- Feedback status: All / New / Reviewed
- Menu editor: All / Available / Sold out

Keep chips for scrollable category lists and multi-select highlights.

### 5.4 Inset grouped rows instead of dense cards/tables

For Branches, Staff, Feedback inbox, access points and admin lists on phones: white
grouped list (`rounded-[20px] border divide-y`), row `min-h-14`, title 17px, subtitle
15px muted, trailing status badge or chevron. Settings hub already follows this; reuse
its row component.

---

## Phase 6 — Docs and verification

1. Update the design reference: §3 type scale, §4.1 radius, §7.1 buttons, §8.4 header and
   tab bar, §9.2 and §9.3 guest layouts, §10 dialogs and segmented controls, §19 note
   about this brief.
2. Update `CLAUDE.md` if it mentions old sizes.

### Acceptance checklist

- [ ] Phone text: nothing under 13px except badges (12px); no `text-[10px]` / `text-[11px]` left.
- [ ] Body 16px on guest pages; menu item names 17px; hints 13px.
- [ ] Buttons and inputs ≥ 44px tall on phones (primary 48px); desktop sizes unchanged.
- [ ] 320px: no horizontal overflow, nothing truncated that carries meaning, tab bar labels fit.
- [ ] Browser text size at 130%: layouts still usable, no overlapping text.
- [ ] Guest menu shows rows on phone, grid ≥ 640px; items without photos have no empty tile.
- [ ] Menu sticky area ≤ 120px tall on phones.
- [ ] Dashboard Home shows at most one banner/card at the top.
- [ ] Phone dialogs are page sheets with Cancel and a sticky bottom primary.
- [ ] Contrast ≥ 4.5:1 maintained; focus rings visible; reduced motion/transparency respected.
- [ ] No V2 UI introduced; no mock data; success states only after server confirmation.
- [ ] `pnpm typecheck && pnpm lint && pnpm test && pnpm build` green; responsive e2e passes
      (update snapshots/selectors that depended on old sizes).
- [ ] Screenshots at 320, 375, 390, 430, 768, 1024 for: guest profile, guest menu,
      dashboard Home, Menu editor, one dialog.

## Out of scope

Dark mode, new features, copy changes, V2 areas, desktop layout changes (sizes at `lg`+
stay as they are).