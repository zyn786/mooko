# Site spec: fixes after the spec

The spec documents the code at `cf0297f`. This file lists the findings fixed afterwards
(2026-12-29), so a reader knows which "Known issues" no longer hold. Page and handler specs are not
rewritten; their screenshots and measurements stay as recorded.

| Finding (where recorded) | Fix |
|---|---|
| Soft 404s (HTTP 200) across the admin area for signed-in non-admins (`admin/*`, Step 9) | The proxy answers 404 for `/super-admin*` when the user has no active `super_admin` role, before the page streams (`src/lib/supabase/proxy.ts`). The layout still checks role and AAL2. `/super-admin/events` also 404s with `V2_EVENTS` off |
| Signed-out `/onboarding` answers 200 with a streamed redirect (`public/onboarding.md`) | `/onboarding` added to the proxy's protected prefixes: 307 to `/login?next=%2Fonboarding` (`src/lib/navigation.ts`) |
| Signed-out CSV exports and menu scan redirect to sign-in (`api/api-feedback-export.md`, `api/api-analytics-export.md`, `api/api-menu-import.md`, journeys J7/J8) | 401 for the exports and payment proof; the menu scan returns its JSON error shape ("Your session ended…") |
| Subscriptions cron compares its secret with `!==` and reports `ok` after a failed sweep (`api/api-cron-subscriptions.md`) | Constant-time `bearerMatches` shared with the tick (`src/lib/security/secret.ts`); a failed sweep answers 500 `{ ok: false, sweep: "failed" }` |
| `/api/payments/proof` drops `no-store` after the rate-limit check (`api/api-payments-proof.md`) | Every reply goes through one helper that sets `no-store` |
| `/api/events` has no rate limit (`api/api-events.md`) | 1,500 beacons per hour per address (hashed IP) per restaurant (120 until 2026-12-31, too low for a café's shared Wi-Fi), checked after the reply; over the limit the beacon is dropped and the answer stays 204 |
| The two upload signers share one rate-limit key (`api/api-admin-uploads-sign.md`) | Admin brand uploads use `brand-upload:<id>` |
| Analytics export and QR download unlimited (`api/api-analytics-export.md`, `api/api-qr-id.md`) | 30 exports and 120 QR downloads per hour per user |
| Camera header reads `V2_LOYALTY === "on"` without trim or dependencies (PROGRESS Step 1) | `next.config.ts` uses `isV2Enabled` from `src/config/flag-rules.ts` (no `server-only`, shared with the proxy) |
| `window.confirm` dialogs (Step 9) | `ConfirmDialog` (`src/components/confirm-dialog.tsx`) on Wi-Fi remove, payment method remove, admin revoke, subscription cancel, restaurant suspend/archive, event replay and brand-page row remove; approving a payment and granting admin now confirm too |
| Horizontal overflow on the Mooko page editor at 320/390 (`admin/super-admin-brand-page.md`) | `min-w-0` on the fold-row fieldset |
| Overflow on the restaurant Plan and Menu tabs at 390 (`admin/super-admin-restaurants-id.md`) | `grid-cols-1` (minmax) instead of an implicit auto column |
| 16px-wide status button in the restaurant header (`admin/super-admin-restaurants-id.md`) | `shrink-0` on the trigger |
| Zod's built-in English messages on Categories and Plans (`admin/super-admin-categories.md`, `admin/super-admin-plans.md`) | Written messages for every rule in `src/features/super-admin/schemas.ts` |
| Plans page says limits are "not enforced yet" (`admin/super-admin-plans.md`, journey J10) | Text says limits stop owners adding more once reached |
| Admin create page says "(pending approval)" though Approve now exists (`admin/super-admin-restaurants-create.md`) | "Creates the restaurant (pending, or approved with Approve now)…" |
| Wrong reason on Home/Menu/Profile preview for a paused café (`owner/dashboard.md`, journey J11) | `notLiveReason`: suspended, archived, unpublished, plan ended, else awaiting approval |
| Menu card header at 320 truncates the category to "B…" and the price runs into "Available" (PROJECT_STATUS 2026-12-18) | Under 400px the name takes its own line; under 360px the Available word is visual-hidden (the switch keeps its name) |
| Categories: hidden state invisible on phones; a failed reorder could leave the order half-changed (`admin/super-admin-categories.md`) | Status pill shown on phones; saved rows are put back when one save fails |
| Admin two-factor setup can't be resumed (`admin/super-admin.md`) | The setup screen says to finish there and to delete an earlier scanned entry |

## Still open

- **Branch Wi-Fi** (`api/api-wifi.md`, journey J2): only main-location Wi-Fi is served. Owner question:
  should branch Wi-Fi be guest-facing?
- **Local database calls production** (PROGRESS Step 1): the `subscriptions-emails` pg_cron job posts to
  the hard-coded production URL from any copy of the database. Needs a migration.
- **Tick job off in production** (`api/api-cron-tick.md`, journeys J13/J14/J16): outbox deliveries wait on it.
- **Dead approval paths** (`public/onboarding.md`): the waiting-for-approval branch and `pending_exists`
  only show for older pending rows or admin-created restaurants without Approve now.
