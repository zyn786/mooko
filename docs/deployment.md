# Deployment (V1)

## Environments

| Env        | App               | Database                                       | URL                   |
| ---------- | ----------------- | ---------------------------------------------- | --------------------- |
| Local      | `pnpm dev`        | PAYKARO `kriyplhzbsveafxbutew` (Tokyo)         | http://localhost:3000 |
| Preview    | Vercel Preview    | Same project                                   | Vercel preview URL    |
| Production | Vercel Production | Same project                                   | https://mooko.app     |

**One database for everything (owner decision 2026-12-11).** PAYKARO is the production database;
no separate staging or Mumbai project. Consequences:
- Local dev, previews and `mooko-staging.vercel.app` read and write **live data**. Test with
  throwaway restaurants and clean them up.
- `pnpm test:e2e` creates restaurants, feedback and users in this database. Before launch, remove
  test data (E2E Café and other test runs); after launch, run E2E only with an explicit decision.
- Migrations are applied once, to this project; take a backup first (see section 6).

**Function region must sit next to the database.** `vercel.json` pins functions to `hnd1`
(Tokyo), next to PAYKARO; Vercel's default `iad1` (US East) added ~170 ms per DB trip
(~2 s before guest page content appeared, measured 2026-12-08). Keep `hnd1`.

## 1. Email: Resend + DNS (SPF, DKIM, DMARC)

Two things send mail from `mooko.app`, and both go through Resend:

- **Supabase Auth** (sign-in codes, invites) via SMTP.
- **The app** (trial reminders, payment receipts, contact form) via Resend's API (`RESEND_API_KEY`).

### DNS records

In Resend → Domains → Add `mooko.app`, pick the region closest to users, then copy the
**exact** values Resend shows into your DNS provider. They have this shape:

| Type | Name                 | Value (example shape; copy the real one)                    | Purpose                    |
| ---- | -------------------- | ----------------------------------------------------------- | -------------------------- |
| TXT  | `resend._domainkey`  | `p=MIGfMA0GCSqGSIb3DQEB…` (long public key)                 | **DKIM** signs every email |
| MX   | `send`               | `feedback-smtp.<region>.amazonses.com` (priority 10)        | Bounce handling            |
| TXT  | `send`               | `v=spf1 include:amazonses.com ~all`                         | **SPF** for the sender     |
| TXT  | `_dmarc`             | `v=DMARC1; p=none; rua=mailto:dmarc@mooko.app; fo=1`        | **DMARC** policy + reports |

Notes:

- SPF sits on the `send` subdomain (Resend's return-path), so it does not clash with an existing
  SPF record on the root domain (e.g. Google Workspace for `support@mooko.app`). A name may have
  only **one** SPF record. If you do add one at the root, merge the `include:` entries into it.
- **DMARC rollout:** start with `p=none` and read the reports for 1–2 weeks. Once every legitimate
  sender passes, move to `p=quarantine`, then `p=reject`. Create the `dmarc@` mailbox (or use a
  DMARC report service) before adding `rua`.
- Click **Verify** in Resend. All records must show "Verified" before going live.
- Check: send a test sign-in code to a Gmail address. Open "Show original" and confirm
  `SPF: PASS`, `DKIM: PASS`, `DMARC: PASS`.

### Supabase Auth SMTP (production project)

Authentication → Emails → SMTP settings:

| Field         | Value                                  |
| ------------- | -------------------------------------- |
| Host          | `smtp.resend.com`                      |
| Port          | `465`                                  |
| Username      | `resend`                               |
| Password      | a Resend API key (sending access only) |
| Sender email  | `support@mooko.app`                    |
| Sender name   | `Mooko`                                |

Without custom SMTP, Supabase's built-in mailer only delivers to project team members and is
heavily rate limited, so sign-up codes will not reach real owners.

## 2. Environment variables

Search indexing does not depend on these: `robots.txt`, `sitemap.xml` and canonical links use
`SITE_URL` (`src/config/site.ts`, `https://www.mooko.app`). robots.txt allows crawling only on
that host and sends `Disallow: /` everywhere else (staging, previews, localhost). `mooko.app`
redirects to `www.mooko.app` with a permanent (308) Vercel domain redirect.

Set these in Vercel (Production). Values marked secret must **never** start with `NEXT_PUBLIC_`.

| Variable                               | Secret | Where it comes from                                                   |
| -------------------------------------- | :----: | --------------------------------------------------------------------- |
| `NEXT_PUBLIC_APP_URL`                  |        | `https://www.mooko.app` (must be `https://`: it sets the Secure flag on auth cookies and is the base of QR, email and sign-in links) |
| `NEXT_PUBLIC_SUPABASE_URL`             |        | Production project → Settings → API                                   |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` |        | Production project → API keys (`sb_publishable_…`)                    |
| `SUPABASE_SERVICE_ROLE_KEY`            |  yes   | Production project → API keys (secret key)                            |
| `APP_ENCRYPTION_KEY`                   |  yes   | `openssl rand -hex 32`. Encrypts Wi-Fi passwords; changing it later makes saved ones unreadable |
| `CRON_SECRET`                          |  yes   | `openssl rand -hex 32`. Same value goes into Supabase Vault (step 3)  |
| `RESEND_API_KEY`                       |  yes   | Resend → API keys (sending access, domain `mooko.app`)                |
| `RESEND_FROM_EMAIL`                    |        | `Mooko <hello@mooko.app>`                                             |
| `CLOUDINARY_CLOUD_NAME`                |        | Cloudinary dashboard                                                  |
| `CLOUDINARY_API_KEY`                   |  yes   | Cloudinary dashboard                                                  |
| `CLOUDINARY_API_SECRET`                |  yes   | Cloudinary dashboard                                                  |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`       |        | Cloudflare Turnstile widget for `mooko.app`                           |
| `TURNSTILE_SECRET_KEY`                 |  yes   | Same Turnstile widget                                                 |
| `V2_EVENTS`, `V2_IDENTITY`             |        | V2 flags, `off` until go-live (`docs/v2/M1-events.md`, `docs/v2/M3-identity.md`). `V2_IDENTITY=on` needs `V2_EVENTS=on` |
| `STAFF_PIN_PEPPER`                     |  yes   | Only with `V2_IDENTITY=on`: `openssl rand -hex 32`. Never in the database; changing it means every counter-staff PIN must be set again |
| `V2_CUSTOMERS`                         |        | V2 customer profiles (`docs/v2/M4-customers.md`), `off` until go-live. Needs `V2_EVENTS=on` and the four WhatsApp values |
| `WHATSAPP_APP_SECRET`                  |  yes   | Meta app → Settings → Basic → App secret (32 hex). Checks webhook signatures |
| `WHATSAPP_VERIFY_TOKEN`                |  yes   | Any random string (16+ chars), entered again in the Meta webhook setup |
| `WHATSAPP_PHONE_NUMBER_ID`             |        | Meta → WhatsApp → API setup → Phone number ID (digits) |
| `WHATSAPP_BUSINESS_NUMBER`             |        | The number guests message, E.164 (`+92…`) |
| `V2_LOYALTY`                           |        | V2 loyalty (`docs/v2/M5-loyalty.md`), `off` until go-live. Needs `V2_EVENTS`, `V2_IDENTITY` and `V2_CUSTOMERS` on. Redeploy after changing it (the camera permission header is set at build time) |
| `DEEPSEEK_API_KEY`                     | secret | Menu scan (`docs/menu-import.md`) and AI in "Help me choose". Optional: without it both are hidden. Server-only |
| `V2_AI_PICKS`                          |        | Guests can type a wish in "Help me choose"; `off` by default. Needs `DEEPSEEK_API_KEY`. Their words go to DeepSeek (China) |
| `MENU_IMPORT_DAILY_LIMIT`              |        | Optional scans per restaurant per 24 h, 1–100 (default 10) |
| `V2_NOTIFICATIONS`                     |        | V2 notifications (`docs/v2/M6-notifications.md`), `off` until go-live. Needs `V2_EVENTS` on and the three VAPID values |
| `VAPID_PUBLIC_KEY`                     |        | Web push public key (`pnpm exec web-push generate-vapid-keys`). Required while `V2_NOTIFICATIONS=on`. Sent to browsers by the server; never `NEXT_PUBLIC_` |
| `VAPID_PRIVATE_KEY`                    | Secret | Web push private key. Required while `V2_NOTIFICATIONS=on`. Changing the pair orphans every guest subscription |
| `VAPID_SUBJECT`                        |        | `mailto:` address (or https URL) push services can contact. Required while `V2_NOTIFICATIONS=on` |
| `V2_ANALYTICS`                         |        | V2 analytics (`docs/v2/M7-analytics.md`), `off` until go-live. Needs `V2_EVENTS` on. Guest numbers come from `V2_CUSTOMERS` and `V2_LOYALTY` |
| `V2_ORDERS`                            |        | V2 table orders (`docs/v2/M8-orders.md`), `off` until go-live. Needs `V2_EVENTS`, `V2_IDENTITY` and `V2_CUSTOMERS` on. Stamps per paid order need `V2_LOYALTY`; alerts need `V2_NOTIFICATIONS` |
| `V2_BROADCASTS`                        |        | V2 broadcasts (`docs/v2/M9-broadcasts.md`), `off` until go-live. Needs `V2_EVENTS`, `V2_CUSTOMERS` and `V2_NOTIFICATIONS` on. Push needs the VAPID keys, email needs `RESEND_API_KEY`; the cron tick sends them |

Check them before deploying (prints names only, never values):

```bash
node --env-file=.env.production.local scripts/check-env.mjs --production
```

## 3. First production deploy (in order)

1. **Database:** PAYKARO (`kriyplhzbsveafxbutew`) is production. Confirm daily backups on its plan
   (or enable Point-in-Time Recovery) and remove test data (E2E Café, test restaurants, feedback
   and users created by E2E runs) before launch.
2. **Migrations:** all are already applied to PAYKARO. Check with
   `pnpm supabase migration list` (local and remote columns match).
3. **Cron secret in Vault.** Needs migration `20261212100000_fix_cron_secret_and_url` first (before
   it, the placeholder was saved under the wrong name, so this update matched nothing and every
   cron email call got 403). Then, in the SQL editor:
   `select vault.update_secret((select id from vault.secrets where name = 'app-cron-secret'), '<CRON_SECRET>');`
4. **Auth settings:**
   - Site URL `https://www.mooko.app`; redirect URL `https://www.mooko.app/auth/callback`
     (www is canonical; the apex 308-redirects to it).
   - Email OTP templates use `{{ .Token }}`. Magic Link template: subject
     `Your Mooko sign-in code`, body = `supabase/templates/magic_link.html` (built from the shared
     mailer layout by `pnpm email:auth-templates`; shows the code and a one-tap link that works in
     any browser). Site URL must be the app URL: the link is `{{ .SiteURL }}/auth/callback?…`.
   - Custom SMTP as in section 1.
   - Turn on leaked-password protection (Authentication → Password security).
5. **Vercel:** set the env vars (section 2), add domains `mooko.app` and `www.mooko.app`
   (www → apex redirect), deploy.
   **Serve directly from Vercel; no proxy (e.g. Cloudflare orange cloud) in front.** Per-IP rate
   limits read the first `x-forwarded-for` entry (`src/lib/security/request.ts`), which Vercel
   sets itself. Behind another proxy a client can forge it and skip every per-IP limit; with no
   header at all, every visitor shares one "unknown" bucket. Adding a proxy means changing
   `getClientIp` to that proxy's trusted header first.
6. **First Super Admin:**
   `node --env-file=.env.production.local scripts/grant-super-admin.mjs you@example.com`,
   then sign in at `/login` and enrol an authenticator app (MFA).
7. **Plans:** review prices and limits in Super Admin → Subscriptions → Plans, and add a payment
   method (Super Admin → Payments → Payment methods) so owners can pay.
8. **Smoke test** (section 4). Then register a real test restaurant end to end: sign-up code email
   arrives, page goes live, QR code scans, feedback arrives.
9. **Advisors:** run Supabase security and performance advisors on the production project.
   Expected and by design (reviewed on staging 2026-12-11, see `cleanup-report.md`): "RLS enabled,
   no policy" on `app.rate_limits` and `subscription_notifications`; SECURITY DEFINER functions
   callable by `anon` (3 gated guest-page helpers) and `authenticated` (the RPC pattern); "unused
   index" notices until real traffic builds up. Anything else needs a look.

## 4. Smoke test

Read-only; safe against production. Exit code 0 = all passed.

```bash
pnpm smoke https://mooko.app
pnpm smoke https://mooko.app --restaurant <a-live-slug>
```

It checks:
- public pages return 200 with the right content;
- unknown URLs return 404;
- security headers are present (plus HSTS on https);
- `/dashboard` and `/super-admin` redirect signed-out visitors to login;
- the cron endpoint refuses calls without the secret (it fails if `CRON_SECRET` is unset);
- an invalid QR code goes to `/t-not-found` with `no-store`;
- the service worker is never cached and lists the private paths it skips;
- the manifest is valid;
- optionally, a given restaurant is live rather than showing the unavailable page.

## 5. Every later release

1. CI green: `pnpm typecheck && pnpm lint && pnpm test && pnpm build`. E2E writes to the live
   database (single project), so run it only when deliberately chosen, and clean up after.
2. New migrations: take a backup, then `pnpm supabase db push --remote` (there is no staging DB to
   try them on first, so keep migrations small and reversible). Without `--remote` the CLI targets
   the local database. Run it with `--dry-run` first and check the target and the file list.
   Never edit an applied migration; add a new one.
3. Deploy, then `pnpm smoke https://mooko.app`.

## 6. Backups

| What | How | Kept |
| --- | --- | --- |
| Database (automatic) | Supabase **Pro** plan daily backups | 7 days |
| Database (point in time) | Supabase **PITR** add-on: restore to any second | 7 days (recommended for launch) |
| Database (off-site) | Weekly `pnpm supabase db dump --linked -f backup-YYYY-MM-DD.sql` (schema) and `--data-only` (data), stored outside Supabase (e.g. an encrypted Google Drive folder) | 8 weeks |
| Photos | Cloudinary keeps originals; the DB stores only their URLs | Cloudinary account lifetime |
| Code + migrations | Git (`main`) | Forever |

- The free plan has **no** backups: production must be on Pro before the first customer.
- **Restore drill, once per quarter:** restore the latest dump into a scratch Supabase project,
  run `pnpm smoke <scratch-url>` against a preview pointed at it, then delete the project.
- Dumps contain personal data (owner emails, guest feedback). Keep them encrypted and
  delete ones older than 8 weeks.

## 7. Rollback plan

Decide within **10 minutes** of a bad release: if `pnpm smoke https://mooko.app` fails, guests
can't open pages, or error rates jump, roll back first and debug afterwards.

**App only (no new migration in the release)**
1. Vercel → Deployments → the last good production deployment → **Promote to Production**
   (instant; no rebuild).
2. `pnpm smoke https://mooko.app --restaurant <a live slug>`.
3. Revert the bad commit on `main` so the next deploy doesn't bring it back.

**Release included a migration**
- Migrations are written to be **additive** (new tables/columns/functions; nothing dropped or
  renamed in the same release), so the previous app version keeps working against the newer
  schema. Roll back the app as above and leave the database alone.
- If the migration itself broke data: put the app in maintenance (promote the previous
  deployment), then write a **new forward migration** that fixes it. Never edit or delete an
  applied migration.
- Last resort (data loss or corruption): restore with PITR to just before the migration ran.
  Restoring rolls back *everything* written after that point (new feedback, scans, sign-ups),
  so note the time and tell affected customers.

**What never changes in a rollback:** QR/NFC URLs (`/b/<slug>/<code>` and older `/t/<code>`) and guest page URLs
(`/b/<slug>`) are permanent; printed codes must keep working on every version.

**Secrets leaked:** rotate in this order: Supabase service role key, `CRON_SECRET` (and the
Vault copy), Resend, Cloudinary and Turnstile keys. Redeploy after each rotation.
`APP_ENCRYPTION_KEY` is **not** rotated casually: stored Wi-Fi passwords are encrypted with it,
so rotating needs a re-encryption step first.

## Production checklist

- [ ] Resend domain verified: DKIM, SPF (`send`), DMARC `p=none` (→ quarantine after 2 weeks)
- [ ] Supabase Auth custom SMTP via Resend; test code delivered to Gmail with SPF/DKIM/DMARC PASS
- [ ] Auth Site URL + redirect URL; OTP templates use `{{ .Token }}`
- [ ] Leaked-password protection on
- [ ] Migrations applied; `app-cron-secret` set in Vault = `CRON_SECRET`
- [ ] Cron jobs present: `subscriptions-maintenance`, `subscriptions-emails`, `rate-limits-purge`
- [ ] No proxy in front of Vercel (per-IP rate limits trust `x-forwarded-for`)
- [ ] `check-env.mjs --production` passes
- [ ] Domain + HTTPS; apex → `www`
- [ ] Super Admin created and MFA enrolled
- [ ] Plans reviewed; at least one payment method active
- [ ] Backups / PITR confirmed
- [ ] `pnpm smoke https://mooko.app` passes
- [ ] Printed QR code and NFC tag tested against the production URL
- [ ] Security + performance advisors clean
