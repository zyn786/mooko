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
| 2–11 | Not started | | Active V1 list in IMPLEMENTATION_PLAN.md |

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
