# Menu scan (AI menu import)

Owner request 2026-12-16, rebuilt from the owner's `mooko-menu-import.zip` on Mooko's schema and
conventions. Decision: **add only** (no "replace my menu" mode).

## What it does

On **Dashboard → Menu**, owners and managers see **Scan menu** at the top (only when
`ANTHROPIC_API_KEY` is set). They take photos or upload up to 6 photos or a PDF of their printed
menu. Claude reads them into a draft. They check the draft and edit names, prices, sizes,
descriptions and tags, untick what they don't want, then press **Add N items**.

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
| Photos shrunk in the browser to 2000 px JPEG | `src/features/menu-import/image-prep.ts` |
| Upload, auth, daily limit, 55 s deadline | `src/app/api/menu-import/route.ts` (`maxDuration` 60) |
| File checks by bytes (JPG/PNG/WebP/PDF, ≤6 files, ≤4 MB total, PDF ≤3.5 MB) | `src/lib/menu-import/files.ts` |
| Claude call (official SDK) | `src/lib/menu-import/provider.ts` |
| Pages read 3 at a time; a failed page is skipped with a warning | `src/lib/menu-import/service.ts` |
| Model answer → safe draft (prices, case, tags, sizes, flags, merge) | `src/lib/menu-import/normalize.ts` |
| Review edits and checks | `src/features/menu-import/draft-ops.ts` |
| Add: Zod, owner/manager check, minor units, RPC | `src/features/menu-import/actions.ts` |

The route saves nothing. The draft lives in the browser until **Add**.

## The AI call

- `@anthropic-ai/sdk`, `client.beta.messages.stream(...).finalMessage()`, SDK retries (2).
- Model `claude-opus-5-5` by default; `MENU_IMPORT_MODEL` overrides it (the zip used
  `claude-sonnet-5-5`, which is cheaper and is a fine choice here).
- Structured output: `output_config.format` with a JSON schema (`prompt.ts`). The zip forced a
  tool call (`tool_choice`), which current models reject with a 400.
- `output_config.effort: "low"`: transcription, not reasoning; keeps a page well inside 60 s.
- Server-side refusal fallback on (`server-side-fallback-2026-07-01`, `fallbacks: "default"`).
- The menu file is treated as data: the system prompt says to ignore any text in it that reads like
  an instruction, and the answer is schema-constrained and validated again in `normalize.ts`.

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
| `ANTHROPIC_API_KEY` | Secret, server-only. Without it the button is hidden and the route returns 503. |
| `MENU_IMPORT_MODEL` | Optional model id. Default `claude-opus-5-5`. |
| `MENU_IMPORT_DAILY_LIMIT` | Optional, 1–100. Default 10 scans per restaurant per 24 h. |

## Privacy

Menu photos go to Anthropic only to be read. Mooko doesn't store them. Anthropic is listed as a
processor on `/privacy` while the scan is configured. Only file count and item count are logged.

## Tests

- `tests/unit/menu-import.test.ts`: normalizer, draft ops, file checks, service, Claude reader
  (fake SDK client, so no API calls).
- `tests/unit/menu-import-action.test.ts`: price conversion, role checks, error messages.
- `supabase/tests/menu_import_smoke.sql`: who may scan or add, daily limit, merge and order,
  all-or-nothing, plan limit, RLS. The tenant matrix covers `menu_import_runs`.
- Browser check on the local stack (320 px and desktop) with the scan answer stubbed in the browser.
  No live Claude call has been made yet: that needs a key and costs a few cents per page.

## Limits to know

- Vercel Hobby stops a function at 60 s. One to three clear pages fit; big menus should be
  scanned a few pages at a time (the dialog says so if it times out).
