# V2 milestone M2: mailer

_2026-12-16. No database change, no new env var, no route. Nothing V2 sends email yet: the
templates are used by Identity (M3), Notifications (M6) and Analytics (M7)._

## Owner decisions (2026-12-16)

1. **Sign-in emails stay on Supabase SMTP.** Supabase keeps sending the code / magic link over
   Resend SMTP; sign-in tokens never pass through Mooko's code. The template is built from the
   same layout as every other Mooko email (`supabase/templates/magic_link.html`). No Send Email
   Hook.
2. **Templates are a typed HTML shell, not React Email.** No new dependency.

## What it is

| Piece | Where |
|---|---|
| Mailer (shared infrastructure, not an engine) | `src/lib/mailer/index.ts`: `sendMail(email, provider?)`, `getEmailProvider()` |
| Provider interface | `src/lib/mailer/types.ts` (`EmailProvider`); Resend in `resend.ts` |
| Layout | `src/lib/mailer/layout.ts`: `renderEmail({ preheader, title, blocks, footer })` → HTML + plain text from the same blocks |
| Templates | `src/lib/mailer/templates.ts`: `authSignInEmail`, `welcomeEmail`, `staffLockedEmail`, `weeklyDigestEmail` |
| Auth template file | `supabase/templates/magic_link.html` (`pnpm email:auth-templates`); local stack uses it via `supabase/config.jsonc` |
| Tests | `tests/unit/mailer.test.ts`; V1 `tests/unit/email.test.ts` unchanged and passing |

- `sendMail` never throws. Results: `{ sent: true, providerId }` or `{ sent: false, reason }`
  (`not_configured`, `test_address`, `unreachable`, `rejected`). Fixture domains
  (`@test.mooko.app`, `@t.mooko`) are never sent to.
- **Idempotency.** `idempotencyKey` becomes Resend's `Idempotency-Key` header (kept 24 h).
  Event handlers will pass `<event id>:<template>`, so a redelivered event sends once.
- **Layout.** Brand tokens from CLAUDE.md (black, lime dot, #F7F7F5 background, white card with
  #E7E7E3 border, 16 px card radius, 12 px controls, 48 px button). Every value is escaped;
  links must be `https://` (http only for localhost) or start with `{{ .SiteURL }}`, so
  `javascript:` and broken attributes are refused. Stats sit two per row with a fixed table
  layout, so nothing overflows at 320 px.
- **V1 path.** `src/lib/email.ts` `sendEmail` now delegates to `sendMail` with the same
  behaviour (same request body, same `{ sent }` result, same logs). V1 templates (billing,
  invites, feedback alerts) are not restyled in M2; moving them onto the shared layout changes
  what V1 owners receive, so that waits for an owner OK.

## Templates

| Template | Sent on | To | Content |
|---|---|---|---|
| Sign-in | Supabase Auth (`signInWithOtp`) | anyone signing in | 6-digit `{{ .Token }}` + one-tap link `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email` (works in any browser; `/auth/callback` already verifies token hashes) |
| Welcome | `owner.signed_up` | the owner | three setup steps, link to the dashboard |
| Staff alert | `staff.pin_locked` | owners | staff name, device, branch, locked-until in the restaurant's time zone, link to Staff |
| Weekly digest | `analytics.weekly_digest_ready` | owners | visits, new and returning guests; paid orders and revenue only when the order engine is on; stamps and rewards only when loyalty is on; change vs the previous week. Counts only |

Callers resolve ids to names before rendering; event payloads stay ids and numbers.

## Verified locally

- Real sign-in through the local Supabase Auth with the new template, read back from Mailpit:
  subject right, the code signs in, and (on a second request) the link's token hash signs in.
- All four emails rendered in Chromium at 320 px: no horizontal overflow
  (`auth`, `welcome`, `staff`, `digest`).

## Going live (owner)

1. Supabase → Authentication → Emails → **Magic Link**: subject `Your Mooko sign-in code`,
   paste `supabase/templates/magic_link.html`. Check Site URL is `https://www.mooko.app`.
2. Send yourself a code and confirm SPF, DKIM and DMARC pass (outside task: sending domain,
   `docs/deployment.md` §1).
