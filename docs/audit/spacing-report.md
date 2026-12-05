# Spacing report (2026-12-05)

Branch `production-readiness`. Covers the whole `src/` tree: guest pages, marketing, auth, owner dashboard,
Super Admin.

## The rule

All spacing (padding, margin, gap, `space-*`, inset, scroll margin) comes from Tailwind's 4 px spacing scale
(`p-4`, `gap-3`, `mt-0.5` …). Raw lengths written as arbitrary values, for example `mt-[13px]` or `gap-[0.4rem]`, are
not allowed.

Enforced by `tests/unit/spacing-tokens.test.ts` (runs in `pnpm test`). It fails and lists the file and class
for any raw `px`/`rem`/`em` spacing value. These are allowed:

- percentages, and `calc()`/`min()`/`max()`/`env()`, for safe-area insets and centring
- `-left-[9999px]` in `honeypot.tsx`, which hides the bot-trap field off screen
- four fixed values in `dashboard/tab-bar.tsx` (`px-[8px]`, `px-[4px]`, `-top-[4px]`, `-right-[4px]`), added
  2026-12-05

The phone tab bar is fixed-size, like native iOS and Android tab bars. That way all five tabs still fit when the
phone's text size is 200%: with rem-based padding they overflowed at 320 px. Its labels are capped with
`text-[min(0.6875rem,15px)]`.

Current result: **0 offenders**.

## What the scale looks like in use

Most used spacing classes in `src/**/*.tsx` (counts of occurrences):

| Class | Uses | Typical use |
| --- | --- | --- |
| `gap-3` | 148 | rows of controls, card grids |
| `gap-2` | 145 | button groups, chip rows |
| `px-4` | 88 | page gutter on phones, list rows |
| `px-3` | 64 | chips, compact inputs |
| `gap-1.5` | 57 | icon + label, badge rows |
| `mt-2` / `mt-3` / `mt-1` | 54 / 50 / 49 | text under headings |
| `p-4` / `p-6` | 44 / 27 | card padding (phone / desktop) |

## Shared rhythm

| Where | Phone | Desktop |
| --- | --- | --- |
| Page gutter | `px-4` (with safe-area insets) | `lg:px-8` |
| Card padding | `--card-px: 4` (16 px) | `sm:--card-px: 6` (24 px) |
| Gap between cards | `--card-gap: 5` (20 px) | `sm:--card-gap: 6` (24 px) |
| Section stack | `space-y-5` / `space-y-6` | same |
| Dialog body | `px-5 py-4/5` | `sm:px-6` |
| Sticky footers (dialogs) | `px-5 py-4`, buttons `h-11` | `sm:px-6` |

The `Card` primitive defines its spacing with CSS variables, so every card gets the same padding unless a page
overrides it on purpose.

## Touch spacing

- Every button, select, switch and checkbox has a 44 × 44 px touch area through the `hit-target` utility, which
  adds an invisible `::after` and doesn't change layout.
- Inputs and chips are `h-11`/`min-h-11` (44 px).
- `responsive.spec.ts` checks on phones that touch targets are ≥ 44 px and ≥ 8 px apart, and that nothing sits
  under the tab bar.

## Large text (200 %)

The dashboard was audited at 100 % and 200 % root font size on every page with scratch scripts: 0 px of
horizontal overflow at 200 %. The fixes were:

- Rows that held text plus actions now wrap (`flex-wrap`) instead of truncating.
- Grids use `[&>*]:min-w-0` so long words can't push columns wider.
- Long e-mails and file names use `break-all`.

The only text still truncated is long URLs on the QR page. A copy button sits next to each one.

## Open

- Visual regression baselines aren't committed yet (see `testing.md`). Record them on the CI OS so spacing
  regressions show up as image diffs too.
