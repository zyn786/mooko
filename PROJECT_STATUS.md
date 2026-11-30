# Mooko — Project Status

_Last updated: 2026-12-01_

## Current phase

**Phase 1 — Foundation, database, auth: in progress.**

> Scope change 2026-12-01: loyalty, rewards, terminal, customer accounts/wallet moved
> to V2. DoD items below for those areas are V2 and not tracked for V1.

## Phase 0 audit findings

| Area | Finding |
|---|---|
| Repository | `D:\Zuoyi` was empty (no files, no git). Greenfield build confirmed by owner. `git init` done on `main`. |
| Existing code / schema / tests / deploy | None. |
| Toolchain | Node 24.14.1, npm 11.11, pnpm 10.33, git 2.56, Vercel CLI 58.4 present. **Supabase CLI missing. Docker missing** (needed for local Supabase + pgTAP). |
| Supabase | Account has one unrelated project ("PAYKARO") — must not be touched. Dedicated Mooko project to be created. |
| Shell | Git Bash fails to fork on this machine; PowerShell used for commands. |

## Blockers / needs from owner

- [x] Staging DB: new project creation hit free-tier limit; owner chose to reuse the
      empty **PAYKARO** project (`kriyplhzbsveafxbutew`, ap-northeast-1 Tokyo).
      Production must be a separate project (Mumbai) — Phase 14.
- [ ] Docker Desktop (for local DB + pgTAP RLS tests) — optional if we test against a
      Supabase branch instead. Supabase CLI will be added as a dev dependency.
- [ ] Cloudinary, Resend accounts + keys (needed by Phase 2)
- [ ] mooko.app DNS access (Phase 14)

## Definition of Done tracker

### Customer
- [ ] Public profiles · [ ] QR & NFC · [ ] Menus · [ ] Registration · [ ] Auth
- [ ] Wallet · [ ] Stamps · [ ] Points · [ ] Rewards unlock · [ ] Redemption · [ ] Feedback

### Restaurant
- [ ] Owner management · [ ] Manager access · [ ] Menu mgmt · [ ] Loyalty rules
- [ ] Customers view · [ ] Rewards mgmt · [ ] Staff mgmt · [ ] QR generation
- [ ] Feedback review · [ ] Real analytics

### Staff
- [ ] Lookup · [ ] Stamp award · [ ] Point award · [ ] Redemption · [ ] Audited

### Super Admin
- [ ] Dashboard · [ ] Create restaurants · [ ] Manage restaurants · [ ] Categories
- [ ] Users · [ ] Audit logs

### PWA
- [ ] iPhone install · [ ] Android install · [ ] Standalone · [ ] Icons
- [ ] Offline fallback · [ ] No sensitive cache · [ ] Auth behaviour · [ ] Responsive

### Security
- [ ] RLS verified · [ ] Cross-tenant blocked · [ ] Unauthorised rejected
- [ ] Duplicates prevented · [ ] Secrets protected

### Quality
- [ ] Typecheck · [ ] Lint · [ ] Build · [ ] Critical tests · [ ] E2E journey
- [ ] Mobile + desktop · [ ] Deployment docs

## Phase log

| Phase | Status | Date | Notes |
|---|---|---|---|
| 0 Audit | ✅ Done | 2026-12-01 | Greenfield; docs created |
| 1 Foundation | 🟡 Code complete, awaiting owner config | 2026-12-01 | See Phase 1 report below |
| 2 Onboarding & team | ✅ Done | 2026-12-01 | See Phase 2 report below |
| 3–11 | Not started | | Active V1 list in IMPLEMENTATION_PLAN.md |

## Phase 2 report (2026-12-01)

**Built**
- Migrations `onboarding_and_team` (admin create restaurant → main branch + settings +
  owner invite; admin status changes; add/role/deactivate members; invite acceptance on
  sign-in; all audited) and `audit_logs_plain_ids` (fix: append-only audit rows can no
  longer block user/restaurant deletion)
- Invite model: server ensures an invite-only account exists → DB RPC enforces who may
  add whom (owners: anyone; managers: staff only, which is V2) → membership activates on
  the invitee's first email-code sign-in. Without Resend, UI shows a shareable sign-in
  link instead of claiming an email was sent
- Dashboard shell: desktop sidebar, mobile drawer, restaurant switcher (HttpOnly cookie,
  re-validated every request), role-filtered nav (only built pages listed)
- Pages: overview (real setup checklist + status), restaurant profile (Cloudinary
  signed logo/cover upload, slug, category, contact, Google links, publish toggle),
  branches (add/edit/deactivate; main branch protected), team (invite, role, remove/
  restore access with confirm; managers read-only)
- Super Admin: hidden (404) for non-admins, TOTP MFA enrol/verify gate (AAL2), restaurant
  list with approve/suspend/reactivate/archive, create restaurant + invite owner
- `pnpm admin:grant <email>` bootstrap script for the first Super Admin

**Verified**
- typecheck ✅ · lint ✅ · unit 41/41 ✅ · build ✅ · E2E 75/75 ✅ (4 viewports, real
  sign-in via `/auth/callback`, owner/manager/outsider roles, cross-tenant isolation,
  upload-signing authorisation, no horizontal overflow)
- `supabase/tests/rpc_team_smoke.sql` on staging: MFA required for admin RPCs, invited
  owner powerless until sign-in, managers can't touch owners, last owner protected,
  anon blocked — all pass
- Security advisor: only intentional findings (documented in SECURITY_MODEL §10a)

**Bugs found & fixed during the phase**
- Login form inside a Suspense fallback lost typed input on stream swap
- Audit FK `on delete set null` conflicted with append-only trigger

**Not verified yet**
- Super Admin MFA flow end-to-end in a browser (needs a real authenticator; run
  `pnpm admin:grant you@…`, sign in, scan QR)
- Real email delivery (Resend not configured)

## Phase 1 report (2026-12-01)

**Built**
- Next.js 16.4 (App Router, Cache Components, Turbopack), React 19.3, TS strict, Tailwind 4,
  shadcn/ui (Radix), brand theme (light-only), Inter + Plus Jakarta Sans, safe-area utilities
- Supabase: migrations `foundation` + `consolidate_select_policies` applied to staging —
  profiles (auto-created from auth.users), platform roles, business categories (seeded),
  restaurants, branches, members (+ last-owner guard), member_branches, settings,
  append-only audit log, Postgres rate limiter, SECURITY DEFINER auth helpers in private
  `app` schema, least-privilege grants + RLS on every table
- `@supabase/ssr` clients (server / browser / cookieless public / service-role admin),
  `src/proxy.ts` session refresh + optimistic route guard, `getSessionUser` DAL
- Auth: email one-time code (invite-only, no account enumeration, rate limited),
  `/login`, `/auth/verify`, `/auth/callback` (PKCE + token-hash links), `/forgot-password`,
  sign out; `/dashboard` landing with real memberships; `/`, `/contact`
- Baseline security headers; env validation (Zod)

**Verified**
- `pnpm typecheck` ✅ · `pnpm lint` ✅ · `pnpm test` 41/41 ✅ · `pnpm build` ✅ ·
  `pnpm test:e2e` 36/36 ✅ (320–1440px, no horizontal overflow)
- RLS smoke test on live staging (`supabase/tests/rls_foundation_smoke.sql`): anon isolation,
  cross-tenant read/write blocked, no self-grant of super_admin, status column locked,
  last-owner protection, rate limiter — all pass, fully rolled back
- Supabase security advisor: clean (only expected info on private `app.rate_limits`)

**Not yet verified — needs owner action**
- End-to-end real sign-in (email delivery): requires the Auth email template + URL config
  below, and an invited user (Phase 2 creates invites / first super admin)

**Owner actions**
1. Supabase → Authentication → URL Configuration: Site URL `http://localhost:3000`;
   add redirect URL `http://localhost:3000/auth/callback`
2. Supabase → Authentication → Email Templates → *Magic Link*: include the code, e.g.
   `<p>Your Mooko sign-in code: <strong>{{ .Token }}</strong></p>` (keep the link too)
3. Put the **service_role / secret key** in `.env.local` (not `.env.example`) — needed for
   rate limiting and Phase 2 invites
4. Default Supabase email sender is heavily rate-limited; configure Resend SMTP before
   real testing (Phase 2)
