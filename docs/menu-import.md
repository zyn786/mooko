# Menu scan (AI menu import)

Owner request 2026-12-16, rebuilt from the owner's `mooko-menu-import.zip` on Mooko's schema and
conventions. Decision: **add only** (no "replace my menu" mode).

## What it does

On **Dashboard → Menu**, owners and managers see **Scan menu** at the top (only when
`DEEPSEEK_API_KEY` is set). They take photos or upload up to 6 photos or a PDF of their printed
menu, with a preview of each page. DeepSeek reads them into a draft. They check the draft and edit
names, prices, sizes, descriptions and tags, untick what they don't want, then press **Add N items**.
On an empty menu, Scan menu is the main button.

Checking (2027-01-01):

- One short row per dish (tick, name, price); tapping the name opens the rest. **To check** shows only
  flagged dishes. Retyping a price or pressing **Looks right** settles a flag.
- The scanned page is shown beside the list on wide screens, and behind a **Photo** button on phones.
- Dishes the live menu already has in the same category start unticked ("Already on your menu"). In
  another category they stay ticked and are flagged. Checked in the browser, by name only.
- **Add pages** reads more files into the same draft and keeps the edits. Skipped files are listed with
  **Try again**, which reads only those. Each read counts toward the daily limit.

- Add only: existing items never change. A scanned category with the same name as an existing one
  (case-insensitive) gets the new items at its end; other categories are added after the existing ones.
- Everything is added in one transaction, or nothing is. The menu editor's caps (50 categories,
  500 items) and the plan's menu-item limit apply as usual.
- Items are added available and visible, in the restaurant's currency. Prices are integer minor
  units (converted from the typed text with `parseMajorToMinor`; no floats).
- Flags in the review: missing price, hard to read (with the model's reason), appears twice (an
  exact repeat starts unticked), price outlier (5× off the category median), sizes cut to 6.

## Flow and code

| Step | Where |
| --- | --- |
| Button + dialog (pick → reading → review) | `src/features/menu-import/components/menu-scan-dialog.tsx` |
| Check screen and photo viewer | `scan-review.tsx`, `menu-photo.tsx` (same folder) |
| Photos shrunk in the browser to 2000 px JPEG, smaller if they don't fit together | `src/features/menu-import/image-prep.ts` |
| Upload, auth, daily limit, 55 s deadline | `src/app/api/menu-import/route.ts` (`maxDuration` 60) |
| File checks by bytes (JPG/PNG/WebP/PDF, ≤6 files, ≤4 MB total, PDF ≤3.5 MB) | `src/lib/menu-import/files.ts` |
| Reading one page | `src/lib/menu-import/provider.ts` |
| DeepSeek client (shared with Help me choose) | `src/lib/ai/deepseek.ts` |
| Pages read 3 at a time; a failed page is skipped and named in `failed` | `src/lib/menu-import/service.ts` |
| Model answer → safe draft (prices, case, tags, sizes, flags, merge) | `src/lib/menu-import/normalize.ts` |
| Review edits and checks, existing dishes, merging more pages | `src/features/menu-import/draft-ops.ts` |
| Add: Zod, owner/manager check, minor units, RPC | `src/features/menu-import/actions.ts` |

The route saves nothing. The draft lives in the browser until **Add**.

## The AI call

DeepSeek since 2027-01-01 (owner request); Claude before that.

- `deepseek-flash` through `POST /chat/completions` with plain `fetch`: their only model that reads images.
- Thinking is switched off (it is on by default): this is transcription, and it must fit in 60 s.
- Photos go inside the question. DeepSeek scales a photo down to about 1300 × 1300 pixels in total, so small
  print on a crowded page can get lost: one page per photo, or two halves.
- PDFs can't go inside the question. They are uploaded to DeepSeek's file store with a one-hour expiry (their
  minimum), read, and deleted right after.
- JSON mode promises valid JSON, not its shape. The shape is described in `prompt.ts`, empty keys are left
  out to keep answers short, and `normalize.ts` checks every value.
- One retry after a blank answer, a busy server or a lost connection. Key and balance problems (401, 402) are
  logged with DeepSeek's reason, and the owner reads "isn't working right now", not that their photo is bad.
- The menu file is treated as data: the prompt says to ignore any text in it that reads like an instruction.

## Database (`20261216160000_menu_import.sql`, additive)

- `menu_import_runs`: one row per scan (restaurant, user, status, pages, items found, error code).
  RLS on, no grants: RPCs only.
- `menu_import_start(restaurant, daily_limit)`: owner/manager only; advisory lock; refuses with
  `rate_limited` after `MENU_IMPORT_DAILY_LIMIT` scans (default 10) per restaurant in 24 h.
- `menu_import_finish(run, status, pages, items, error)`: only the user who started it, once.
- `menu_import_apply(restaurant, menu jsonb)`: owner/manager only; first menu (created if none);
  merges by category name; appends; table checks validate names, prices, sizes (≤6, item price =
  cheapest) and tags (`veg`/`spicy`/`new`); caps 50/500; plan trigger; audit `menu.imported`.

All three are `SECURITY DEFINER`, `search_path = ''`, granted to `authenticated` only.

## Settings

| Env var | |
| --- | --- |
| `DEEPSEEK_API_KEY` | Secret, server-only. Without it the button is hidden and the route returns 503. |
| `MENU_IMPORT_DAILY_LIMIT` | Optional, 1–100. Default 10 scans per restaurant per 24 h. |

## Privacy

Menu photos go to DeepSeek, which stores data in China and may use it to improve its models (their privacy
policy, 10 February 2026). Mooko doesn't store the photos. The scan dialog says where they go, and DeepSeek is
on `/privacy` while a key is set. Mooko logs only file and item counts and DeepSeek's error text.

## Tests

- `tests/unit/menu-import.test.ts`: normalizer, draft ops, file checks, service, page reader.
- `tests/unit/deepseek.test.ts`: the DeepSeek client (fake `fetch`, so no API calls).
- `tests/unit/menu-import-review.test.ts`: existing dishes, adding pages, checking, fitting photos,
  failed pages.
- `tests/unit/menu-import-action.test.ts`: price conversion, role checks, error messages.
- `supabase/tests/menu_import_smoke.sql`: who may scan or add, daily limit, merge and order,
  all-or-nothing, plan limit, RLS. The tenant matrix covers `menu_import_runs`.
- Browser check on the local stack (320, 390 and 1280 px) with DeepSeek's answers simulated.
  No live DeepSeek call has been made yet: that needs a key.

## Limits to know

- Vercel Hobby stops a function at 60 s. One to three clear pages fit; big menus should be
  scanned a few pages at a time (the dialog says so if it times out).
