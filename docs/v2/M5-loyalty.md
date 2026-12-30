# V2 milestone M5: loyalty — built

_2026-12-16. Plan and owner answers: `docs/v2/M5-loyalty-plan.md`. Behind `V2_LOYALTY` (needs
`V2_EVENTS`, `V2_IDENTITY` and `V2_CUSTOMERS`). Built and tested on the local Supabase stack only;
production untouched._

Owner answers (2026-12-16): stamps and redemptions at the counter (`/staff`, PIN session on a
registered device) **and** from the dashboard by owners/managers (branch picked); the guest's card
shows a QR the device camera scans, with the 6-character code printed under it for typing;
templates "stamp per visit" and "buy X get 1" (staff-confirmed) plus birthday and welcome
(verified-profile) perks now, "per paid order" in M8; every plan and the trial get loyalty.

## What was built

| Piece | Where |
|---|---|
| Identity SQL API used by loyalty (`app.customer_is_verified`, `app.customer_is_live`, `app.counter_context`, `app.my_member_id`) + monthly `customer.birthday` events | `supabase/migrations/20261216150000_v2_identity_api.sql` |
| Tables `loyalty_programs`, `loyalty_cards`, `loyalty_rewards`, `loyalty_transactions` (ledger), `loyalty_counter_codes` + RPCs + subscriptions | `supabase/migrations/20261216150100_v2_loyalty.sql` |
| SQL tests (programs, join, counter, policy, redeem, merge, birthday, expiry, ledger, rls) | `supabase/tests/loyalty_smoke.sql`; `rls_tenant_matrix.sql` covers the 5 tables; `identity_smoke.sql` expects `loyalty.counter` for PIN staff |
| Engine API | `src/lib/engines/loyalty/index.ts`, `core.ts`; client-safe code format `src/lib/loyalty-code.ts` |
| Handler composition root (tick route + WhatsApp webhook register all handlers) | `src/lib/engines/handlers.ts`; identity's birthday handler in `customers-server.ts` |
| Owner page (template picker, live preview, rules, perks, pause/resume) | `src/app/dashboard/loyalty/page.tsx`, `src/features/loyalty/components/stamp-card-form.tsx`, `perk-form.tsx` |
| Scanner (camera → BarcodeDetector or jsQR; typed code) and counter panel | `card-scanner.tsx`, `counter-loyalty.tsx`; on `/staff` and `/dashboard/loyalty/scan` |
| Guest side: teaser on `/b/[slug]`, card page `/me/card/[slug]` (join, stamps, live QR, rewards), wallet on `/me` | `loyalty-teaser.tsx`, `src/app/me/card/[slug]/page.tsx`, `stamp-card.tsx`, `pass.tsx`, `wallet-list.tsx` |
| Actions (Zod + role/session checks) | `src/features/loyalty/actions.ts`, `schemas.ts`, `queries.ts` |
| Camera permission on `/staff` and `/dashboard` only while the flag is on | `next.config.ts` |
| Privacy text (loyalty line, only while the flag is on) | `/privacy#customer-profiles` |
| Unit tests (29 + 2 identity handler tests) | `tests/unit/loyalty.test.ts`, `tests/unit/customers.test.ts` |

New dependency: `jsqr` 1.4.0 (QR decoding where the browser has no `BarcodeDetector`: iOS Safari,
desktop Chrome on Windows). Loaded only when the camera opens.

## How it works

- **Programs are data.** One row per restaurant and kind (`stamp_card`, `perk_birthday`,
  `perk_profile`). The stamp card has a template (`visit` or `buy_x` + item label), 2–30 stamps,
  reward label, cooldown (0–72 h, default 4), daily cap (1–10, default 1), optional stamp expiry
  (30–730 days since the last stamp), reward validity (1–365 days) and optional branch list.
  Saving bumps `version` (written on every ledger row) and is audited. Pausing keeps cards and
  rewards; guests can't join or collect stamps until it resumes. Saving expires the public page
  cache (`invalidatePublicRestaurant`).
- **Joining is the opt-in.** On the guest page a "Loyalty card" teaser links to `/me/card/<slug>`.
  "Get my card" creates the Mooko profile (cookie) if there is none, then `loyalty_join`. Joining
  as a verified customer grants the welcome perk at once.
- **Counter code.** The card page asks for a 5-minute code (6 characters, look-alike-free
  alphabet), shows it as a QR (`MOOKO-CARD:<code>`) and as text, and refreshes it every 4.5 minutes
  and whenever the tab becomes visible. Only the SHA-256 (`counter:` prefix) is stored; issuing a
  new code ends the card's older ones. One code gives at most one stamp, so a screenshot is useless
  after one use or five minutes.
- **Live card.** While the card page is on screen it asks `cardSnapshotAction` for its counts every 4
  seconds (150 times at most, again when the guest returns to the tab). A new stamp or a full card
  shows a toast and refreshes the page; a used reward only refreshes. The counter code is not
  reissued then, because that would end the code staff still have open.
- **Save your card.** From the first stamp, an unverified guest is asked to confirm WhatsApp (link to
  `/me`), only when WhatsApp is configured. With a reward due, the rewards section asks instead.
- **Stamping.** Staff scan or type the code: `loyalty_counter_open` shows stamps, the reward and
  open rewards, and why a stamp is blocked (paused, branch, cooldown, daily cap, code already
  used). "Add stamp" calls `loyalty_counter_stamp` with a per-open idempotency key, so a retried
  tap never stamps twice. A full card issues a reward (overflow carries over) and publishes
  `stamp.earned`, `card.completed`, `reward.issued`. A visit alone never stamps: staff confirm.
- **Who may stamp.** Permission `loyalty.counter` (owner, manager, `pin_staff`). A PIN session
  uses its registered device's branch (the device and session are re-checked inside the RPC);
  owners and managers pick a branch they can access. 120 counter calls per minute per user.
- **Redeeming** needs the live code (customer present) and a WhatsApp-verified customer; the
  reward row changes once (`available` → `redeemed`) with a ledger row and `reward.redeemed`.
- **Perks.** `customer.verified` → welcome reward at every restaurant where the guest holds a card
  (once per restaurant and customer, `perk_key`). On the 1st of each month `schedule.daily` →
  `identity.onDailyBirthdays` publishes `customer.birthday {customer_id, month}`; the loyalty
  handler issues the birthday reward, valid to the end of that month in the restaurant's time
  zone (once per month, `perk_key`).
- **Merge.** `customer.merged` moves cards (or adds stamps into the survivor's card with
  `merged_out` / `merged_in` rows) and rewards to the surviving customer; combined totals settle.
- **Expiry.** `schedule.daily` → `loyalty.onDailyExpiry`: idle stamps past the program's expiry
  (`stamps_expired`) and rewards past `redeem_by` (`reward_expired`).
- **Ledger.** `loyalty_transactions` is the only ledger: every stamp change writes a row in the
  same transaction as the card's `stamps` cache, with a unique idempotency key. A trigger blocks
  updates and deletes (except a restaurant cascade and set-null FKs).
  `loyalty_card_ledger_stamps(card)` rebuilds a card's count from the ledger.
- **Handlers are always registered** (`registerAllHandlers()` in the tick route and the WhatsApp
  webhook) and do nothing while their flag is off, so a subscription row never turns deliveries
  dead.
- **Flag off:** no nav item, `/dashboard/loyalty*` and `/me/card/*` are 404, no teaser, no counter
  panel, no camera permission, actions return "not available". V1 is unchanged.

## Checks

- `pnpm test:db` 11/11 (new `loyalty_smoke.sql`; tenant matrix covers the 5 loyalty tables).
- typecheck, lint clean; unit tests 30 files, 368 passed; `pnpm build` OK.
- Browser run on the local stack (isolated dev copy on :3100, Playwright, 320 px): owner sets up a
  3-stamp card and welcome perk; teaser appears on the guest page; guest joins (cookie only after
  the tap); staff sign in with a PIN and stamp by typed code; the same code can't stamp twice;
  third stamp issues the reward; redeem disabled until verified; signed fake webhook verifies the
  number and the welcome reward appears; staff redeem; owner stamps from `/dashboard/loyalty/scan`
  with a branch picked. Ledger, card cache and events matched; no failed or dead deliveries;
  0 px horizontal overflow on every screen; no browser errors. `Permissions-Policy` is
  `camera=(self)` on `/staff` and `/dashboard`, `camera=()` on the guest page.
- The camera itself can't be driven in automation: scanning was tested by typed code. Test the
  QR scan on a real Android phone (BarcodeDetector) and an iPhone (jsQR) before go-live.

## Go-live (owner)

1. After the M1, M3 and M4 steps: relink the CLI to PAYKARO, back up, push
   `20261216150000_v2_identity_api.sql` and `20261216150100_v2_loyalty.sql`.
2. Set `V2_LOYALTY=on` (with `V2_EVENTS`, `V2_IDENTITY`, `V2_CUSTOMERS` on) and redeploy: the
   camera header is decided at build time.
3. Try the camera scan on one Android phone and one iPhone at a real counter.
