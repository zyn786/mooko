# Testing audit (Phase 9)

Date: 2026-12-05 · Branch: `production-readiness`

## How to run

| What | Command | Notes |
| --- | --- | --- |
| Unit | `pnpm test` | Vitest, no network. 203 tests. |
| E2E (all engines) | `pnpm build && pnpm test:e2e` | Own server on :3100. Needs `.env.local` with the staging service key (fixtures). |
| One engine | `pnpm test:e2e --project=desktop-webkit` | Projects: `mobile-small`, `mobile`, `tablet`, `desktop` (Chromium); `mobile-safari`, `desktop-webkit`, `desktop-firefox`. |
| Screenshots | `E2E_VISUAL=1 pnpm test:e2e --project=visual` | Opt-in. First run: add `--update-snapshots` to record baselines. |
| Speed gate | `pnpm perf [url]` | Lighthouse 12: mobile mid-4G LCP < 2.5s, desktop LCP < 1.5s, CLS < 0.1, TBT < 200ms. |
| Plan limits (DB) | run `supabase/tests/plan_limits_smoke.sql` on staging | Raises `ALL_PASSED` and rolls back; leaves no data. |

Chromium runs every spec. WebKit and Firefox run the guest, public, marketing, foundation and
layout specs (+ dashboard on desktop); data-changing suites stay on Chromium so staging isn't
written to several times per run.

## What's covered (added in Phase 9)

- **Plan limits**: 79/80/100/101 of 100 (unit); DB smoke at 80%, at 100%, over the limit,
  downgrade (existing items kept and editable, new ones blocked until under the limit), upgrade;
  branches and team too.
- **Email**: `sendEmail` (off without a key, skips test addresses, payload, errors) and every
  billing template, including HTML escaping.
- **Spacing tokens**: fails on raw px/rem arbitrary spacing classes (one documented exception).
- **Responsive** (`responsive.spec.ts`): no horizontal scroll at 320–1920px and at 125/150/200%
  zoom, public and owner pages; nav switch at 1024px; nothing hidden behind the tab bar; touch
  targets ≥ 44px and ≥ 8px apart (phones); keyboard Tab focus is visible; Esc closes sheets and
  dialogs and returns focus.
- **Stress fixture** (`e2e-big-cafe`): Urdu + very long names, 150 items with photos, 3 branches,
  10 team members — guest page, menu, search and dashboard stay readable at 320px and 1366px.
- **Journeys** (`journeys.spec.ts`): guest scan → page → menu → item → feedback (checked in DB);
  owner sign-up → restaurant → category → item → QR → PNG download → print → guest scan → menu.
- **Charts** (`charts.spec.ts`): 1/30/90 points at 360px and 1440px, keyboard + hover tooltip,
  no NaN, empty data.

## Bugs found and fixed by these tests

1. **Menu search ignored text typed before the page was interactive** (slow phones, Safari): the
   box showed the text but nothing filtered. The menu now adopts pre-hydration input.
2. **"A new version of Mooko is available" shown to first-time visitors on Safari**: Safari reports
   the first service-worker install after it has taken control. Updates are now offered only if a
   worker already controlled the page when it loaded.
3. **Dashboard live preview could navigate away** when the frame finished loading before
   hydration (its `onLoad` was missed). Setup now also runs on mount, once per document.
4. **Menu category pills were 40px tall** (below the 44px touch minimum). Now 44px.

## Known gaps / open items

- **Headless Firefox crash** when a star is selected in the feedback *sheet* (content process
  crash inside the test runner; not reproduced in a standalone Firefox script). The test is
  `fixme` on `desktop-firefox` only; Chromium and WebKit cover the flow. Check by hand in desktop
  Firefox before launch (see manual test plan).
- **WebKit keyboard**: Safari leaves some controls out of the Tab order even with Option+Tab, so
  that test asks for ≥ 3 reachable controls there (≥ 4 elsewhere).
- **Synthetic swipe** can't run on WebKit (no `Touch` constructor); covered on Chromium.
- **Design gaps not covered by tests** (design phases reverted): navigation switches only at
  1024px (no 768px rail), dialogs aren't bottom sheets on phones, tables don't become cards, the
  menu editor has no two-pane layout.
- **Visual baselines** aren't committed; record them on the CI machine's OS (fonts differ).
- Firefox project retries once: its headless content process occasionally crashes under load.
- **Feedback rate limit**: real submissions are limited to 30 per IP per hour (and 5 per session
  per restaurant). A full run sends ~3; rerunning the feedback/journey specs many times within an
  hour shows "You've sent several messages already" and fails them. Wait out the hour.

## Last full run (2026-12-05)

Unit 203/203. E2E: 511 passed, 2 failed, 192 skipped (engine/project scoping + the Firefox
`fixme`). Both failures were the feedback rate limit above, after repeated reruns of those specs;
each passed on its own earlier in the session.
