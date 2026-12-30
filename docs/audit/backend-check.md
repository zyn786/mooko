# Backend check — 2026-12-04 (Phase 2)

Builds on the step 5 audit (`2026-12-04-v1-audit.md`). Staging DB `kriyplhzbsveafxbutew`, production
build on :3100. ✅ = verified fine, 🔧 = fixed in this phase, ⚠️ = open (owner action or later phase).

## Auth and sessions

| Check | Result |
| ----- | ------ |
| Login | Passwordless email codes (no passwords to reset or leak). `/forgot-password` explains this. ✅ |
| Brute force | Code requests: 10 / 15 min per IP and 5 / 15 min per email. Code checks: 10 / 15 min per email. Rate limits live in Postgres (`app.rate_limits`), so they hold across serverless instances. ✅ |
| Session expiry | Supabase access token 1 h, refreshed by the proxy on each request; "Sign out everywhere" in Settings → Security. ✅ |
| Cookie flags | 🔧 Were missing `Secure`. Now `Secure` whenever the app URL is https, `SameSite=Lax`, `Path=/` (`src/lib/supabase/options.ts`). `HttpOnly` stays off by Supabase's design (the MFA screen's browser client reads the session); the strict CSP blocks injected scripts. |
| Super Admin | MFA (AAL2) required for every admin page and API. ✅ |
| ⚠️ Owner settings | Turn on leaked-password protection and, optionally, a session time-box (Supabase → Authentication). Not settable from code. |

## Authorization and tenant isolation (IDOR)

- **Database:** `supabase/tests/rls_tenant_matrix.sql` tries every tenant table as the owner of
  another restaurant (read, update, delete, insert, self-invite) and as anon. ✅
- **Server actions:** all 46 parse with Zod and re-check membership + role (step 5). ✅
- **API routes with an id:** 🔧 new `tests/e2e/idor.spec.ts` uses E2E Café's real ids:

  | Route | Anonymous | Other restaurant's owner | Staff (same restaurant) | Owner | Owner (not admin) |
  | ----- | --------- | ------------------------ | ----------------------- | ----- | ----------------- |
  | `GET /api/qr/[id]` | 401 | 404 | 404 | 200 ✅ | — |
  | `POST /api/uploads/sign` (`restaurantId`) | 401 | 403 | 403 | — | — |
  | `GET /api/admin/payments/[id]/proof` | 403 | — | — | — | 403 |

  404 (not 403) for other tenants' QR codes, so their existence isn't confirmed.

## Plan limits, grace and reactivation

- Branches, menu items, team members and QR/NFC codes: Postgres `enforce_plan_limit` triggers on
  **insert only** (team also on re-activation). Existing rows are never touched, so live menus and
  codes stay up after a downgrade. ✅
- Past due → 7-day grace → `/unavailable`; Super Admin sets "active" to restore. E2E-covered
  (`super-admin.spec.ts`, `subscription-lifecycle.spec.ts`). ✅
- ⚠️ Browser tests for the 79% / 80% / 100% / over-limit steps on every limit come in Phase 9.

## Validation and duplicate creates

- Zod on every action and API route; errors are `{ ok: false, error, fieldErrors? }` for actions and
  `{ error }` + status for APIs. ✅
- 🔧 **Idempotent creates** (`src/lib/idempotency.ts`, `src/lib/use-request-id.ts`). Each create form
  makes one request id; the server uses it as the new row's primary key. A double tap, a retry after
  a slow network or a resubmit hits that key and is answered "done" instead of creating a second
  row. Repeats are detected **before** limit checks, so the tap that reaches a plan limit isn't
  reported as "limit reached". Applied to: QR/NFC codes, menu categories, menu items, branches,
  guest feedback (checked before the single-use CAPTCHA token). Team invites were already protected
  by a unique pending-invite index. Proof: a double-click E2E test finds exactly one category in the
  database on all 4 viewports, plus 4 unit tests.

## Database

- Every foreign key has an index (catalog query: 0 missing). Hot paths indexed: feedback
  `(restaurant_id, created_at desc)` and `(restaurant_id, status, created_at desc)`, events
  `(restaurant_id, type, created_at)`, menu `(category_id, sort_order)`, codes `(restaurant_id, created_at)`. ✅
- Lists: feedback and all admin lists are paginated. Unpaginated lists are capped by design
  (codes ≤ 100, branches and team ≤ plan, plans/categories/payment methods a handful). ✅
- Analytics are aggregated into daily buckets in Postgres (RPCs), never raw rows. ✅
- 🔧 **Social links** saved with a delete, one update per platform and an insert (up to ~10 round
  trips, half-saved if one failed). Now one call, one transaction: `save_social_links` (migration
  `20261204120054`, `SECURITY INVOKER` so RLS and column grants apply exactly as before).
- Other multi-row writes (sign-up, reorder, availability, payments, invites) already use single RPCs. ✅
- Migrations: additive only; each saved to `supabase/migrations/` and types regenerated. ✅

## Uploads

- Before: images went straight from the phone. A normal 6–12 MB phone photo was **refused** ("must be
  5 MB or smaller"), and tiny images were accepted.
- 🔧 `src/lib/image-prep.ts`: in the browser, check type (JPG/PNG/WebP) and a 25 MB ceiling, decode
  (honouring EXIF rotation), refuse images that are too small (menu 320 px, cover 600 px, logo
  128 px on the short side), shrink the long side (menu 1600, cover 2400, logo 1024) and re-encode
  photos as JPEG 0.85 (logos keep PNG transparency). A 4032×3024 phone photo goes up as ~300–500 KB.
- Server side unchanged and still enforced: signed upload with the folder locked to the restaurant,
  allowed formats in the signature, Cloudinary downscale on ingest, delivery with `f_auto,q_auto`.
  Payment proofs: magic-byte check + bucket limits (step 5).

## Rate limits (without blocking real guests)

| Endpoint | Limit | Why it's safe for guests |
| -------- | ----- | ------------------------ |
| QR/NFC scan `/t/<code>` | 120 / min per IP | A café's shared Wi-Fi is one IP; 120 scans a minute is far above real use |
| Analytics events | 60 / min per visitor | Per visitor session, not per IP |
| Feedback | 5 / h per browser per restaurant, 30 / h per IP | |
| Wi-Fi reveal | 20 / h per browser, 300 / h per IP, per restaurant | |
| Uploads | 60 / h per user | |
| Login codes | see above | |

Private feedback: guests can't read it (RLS; tested in `public-page.spec.ts` and the tenant matrix). ✅

## Logging, monitoring, timeouts, health

- 🔧 **Error monitoring:** `src/instrumentation.ts` (`onRequestError`) writes every unhandled server
  error as one JSON line (`"type":"server_error"`, route, method, digest, build), with no query
  strings, cookies or user data. Vercel log search and alerts can filter on it. ⚠️ An external
  alerting service (e.g. Sentry) needs an account; it plugs into the same hook.
- 🔧 **Timeouts:** every Supabase call (server, proxy, admin, public clients) now gives up after
  10 s; Resend email 10 s (failures return `sent: false` instead of throwing); Turnstile already had 5 s.
- 🔧 **Health check:** `GET /api/health` returns 200 with `{status, database, latencyMs, version, time}`,
  or 503 when the database doesn't answer within 3 s. No secrets. Never cached; skipped by the proxy.
  Added to `pnpm smoke`.
- **Secrets:** only in env vars; no keys found in `src/` or `scripts/`; `pnpm check:env --production`
  blocks secrets in `NEXT_PUBLIC_*`. ✅
- **CORS:** no `Access-Control-Allow-Origin` on any route, so browsers block cross-site reads;
  cross-site POSTs to upload, Wi-Fi and events get 403 (same-origin check). ✅
- **Headers:** CSP, HSTS (2 years, preload), `X-Content-Type-Options`, `Referrer-Policy`,
  `Permissions-Policy`, `X-Frame-Options` (guest pages frameable only by Mooko). ✅

## Tests run

- `pnpm typecheck`, `pnpm lint`: clean. `pnpm test`: 187 passed (+8 new: idempotency, image prep).
- E2E, 4 viewports: idor (new), public-page, menu, qr, feedback, dashboard-tools, plan-limits,
  self-signup, foundation: 119 passed, 12 skipped, then the menu test fixed (below), 13/13 on a
  2× parallel repeat; double-tap test 9/9.
- `pnpm smoke http://localhost:3100`: 17/17.

### Test fixes found along the way

- `menu.spec.ts`: two parallel repeats could start in the same millisecond and get the same name tag
  (looked like a duplicate create; the database showed two separate requests). Tag now has random
  characters. The "deleted item gone for guests" check now allows for a guest request that was
  already in flight during the delete; the guest cache refreshes every 60 s, so it can't stay stale.
