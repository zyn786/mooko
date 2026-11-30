# Architecture

```
 Browser / installed PWA (iOS, Android, desktop)
   │  HTTPS, HTTP-only Supabase auth cookies
   ▼
 Vercel — Next.js App Router
   ├─ middleware.ts          session refresh, route-group guards
   ├─ Server Components      reads via Supabase (user JWT → RLS applies)
   ├─ Server Actions         mutations: auth + role + Zod → RPC / table write
   ├─ Route Handlers         /t/[code], /api/wifi, /api/uploads/sign, /auth/callback, push
   └─ Service worker (Serwist) static + public assets only
   │
   ▼
 Supabase
   ├─ Auth (email OTP, password, TOTP MFA for admins)
   ├─ Postgres + RLS + SECURITY DEFINER RPCs (loyalty engine)
   └─ pg_cron (redemption expiry)
 Cloudinary (images, signed uploads) · Resend (email)
```

## Route groups

```
src/app/
  (marketing)/   /, /about, /contact, /privacy, /terms
  (auth)/        /login, /register, /forgot-password, /auth/*
  (public)/      /b/[slug]/**, /feedback/[restaurantSlug], /t/[code]
  (customer)/    /wallet/**, /rewards/[rewardId]           — requires session
  dashboard/     /dashboard/**                             — owner|manager (staff → /terminal)
  terminal/      /terminal/**                              — owner|manager|staff
  super-admin/   /super-admin/**                           — super_admin + aal2
```

Active restaurant context for dashboard/terminal: `mooko_restaurant` cookie holding
restaurant id, always re-validated against membership on the server.

## Data access rules

- Presentation components never call Supabase directly; they receive data from
  `src/features/<domain>/queries.ts` (server-only) or call
  `src/features/<domain>/actions.ts`.
- Public pages (`/b/[slug]`) use ISR; profile/menu saves call `revalidateTag`.
- Private pages are dynamic and `Cache-Control: private, no-store`.

## Rendering budget

- Customer pages: Server Components; client JS limited to menu tab nav, join form,
  stamp animation. Target < 100 KB JS gz on `/b/[slug]`.
- Dashboard: charts dynamically imported.
- Terminal: client-heavy by design (search, camera) but small.
