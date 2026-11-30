# Deployment

## Environments

| Env | App | Database | URL |
|---|---|---|---|
| Local | `pnpm dev` | Supabase local (Docker) or staging branch | http://localhost:3000 |
| Staging | Vercel Preview | Supabase project `mooko-staging` | Vercel preview URL / staging.mooko.app |
| Production | Vercel Production | Supabase project `mooko-prod` (separate) | https://mooko.app |

Migrations: `supabase/migrations/*.sql`, applied with `pnpm supabase db push` to
staging on merge to `main`, to production on release tag after staging smoke test.
Never edit an applied migration — add a new one.

## Production checklist

- [ ] Domain mooko.app on Vercel, HTTPS, `www` → apex redirect
- [ ] Supabase Auth: Site URL + redirect URLs (`https://mooko.app/auth/callback`)
- [ ] Custom SMTP via Resend, sender domain verified (SPF, DKIM, DMARC)
- [ ] Email templates use OTP `{{ .Token }}`
- [ ] Migrations applied; `get_advisors` security + performance clean
- [ ] RLS test suite run against production schema (no data)
- [ ] All env vars set (server-only secrets not `NEXT_PUBLIC_`)
- [ ] Error monitoring with PII scrubbing
- [ ] Backups / PITR confirmed on Supabase plan
- [ ] Manifest + SW validated (Lighthouse installable)
- [ ] Printed QR + NFC tag tested against production URL
- [ ] Manual device checklist (`TESTING_PLAN.md`)
- [ ] Critical E2E journey green on staging
- [ ] Production smoke test: profile, OTP login, wallet, terminal award on test restaurant
