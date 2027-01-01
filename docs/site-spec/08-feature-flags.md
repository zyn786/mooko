# Feature flags

Every V2 engine ships behind one environment variable, `V2_<ENGINE>`, off by default. With every flag
off, the app is V1: no V2 page is served (they return 404) and no V2 control is drawn. There are no
other feature flags (no flag service, no per-restaurant switch, no cookie or query override). Branch
`v2-milestones`, 2026-12-18.

## How a flag is read

- **One function:** `isV2Enabled(flag, env = process.env)` (`src/config/flags.ts:31`). A flag is on
  only when `V2_<FLAG>` trimmed is exactly `on` **and** every flag it requires is on
  (`src/config/flags.ts:32-33`). Any other value (`On`, `true`, `1`, empty, unset) means off.
- **Server only.** `src/config/flags.ts:1` imports `server-only`; the browser never sees a flag. Pages
  that depend on a flag decide on the server and either render the V2 part or call `notFound()`.
- **Read per request, but baked into prerendered pages.** Dynamic pages read `process.env` each request.
  Pages Next prerenders at build time keep the flag state of the build (this is why the local
  flags-off check uses a separate build, `.e2e-ui-off`; `PROGRESS.md`, Setup facts).
- **Engine helpers.** Each engine wraps the call in its public API: `isIdentityEnabled`
  (`src/lib/engines/identity/index.ts:69`), `isCustomersEnabled`
  (`src/lib/engines/identity/customers-server.ts:31`), `isLoyaltyEnabled`
  (`src/lib/engines/loyalty/index.ts:30`), `isNotificationsEnabled`
  (`src/lib/engines/notification/index.ts:35`), `isBroadcastsEnabled`
  (`src/lib/engines/notification/broadcasts.ts:41`), `isAnalyticsEnabled`
  (`src/lib/engines/analytics/index.ts:15`), `isOrdersEnabled` (`src/lib/engines/order/index.ts:22`).
  `EVENTS` has no helper; it is read with `isV2Enabled("EVENTS")`.
- **One exception reads the raw variable:** `next.config.ts:59` sends a `Permissions-Policy` that
  allows the camera on `/staff` and `/dashboard` when `process.env.V2_LOYALTY === "on"`. This check
  does not trim and does not look at the required flags (see Known issues).
- **Checked before deploy:** `pnpm check:env` (`scripts/check-env.mjs:47-62`) accepts only `on` or
  `off` for each flag and reports a flag that is on while a flag it needs is off
  (`scripts/check-env.mjs:104-170`), plus the secrets a flag needs (`STAFF_PIN_PEPPER` with
  `V2_IDENTITY`; the WhatsApp values with `V2_CUSTOMERS`; the VAPID values with `V2_NOTIFICATIONS`).

## Flags

| Flag | Engine and milestone | Requires (`flags.ts:21-29`) | Extra env it needs |
|---|---|---|---|
| `V2_EVENTS` | event outbox, `/api/cron/tick` (M1) | none | none |
| `V2_IDENTITY` | counter staff, PINs, devices (M3) | `EVENTS` | `STAFF_PIN_PEPPER` |
| `V2_CUSTOMERS` | guest profiles verified by WhatsApp (M4) | `EVENTS` | `WHATSAPP_*` values (names in `.env.example:35-44`) |
| `V2_LOYALTY` | stamp cards, rewards, wallet (M5) | `EVENTS`, `IDENTITY`, `CUSTOMERS` | none |
| `V2_NOTIFICATIONS` | web push and email to guests and owners (M6) | `EVENTS` | `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` |
| `V2_ANALYTICS` | event-based dashboards (M7) | `EVENTS` | none |
| `V2_ORDERS` | table orders and the live board (M8) | `EVENTS`, `IDENTITY`, `CUSTOMERS` | none |
| `V2_BROADCASTS` | owner broadcasts by push and email (M9) | `EVENTS`, `CUSTOMERS`, `NOTIFICATIONS` | none |
| `V2_AI_PICKS` | guests type a wish in "Help me choose" (`/b/[slug]/menu`, `/o/[code]`), answered by DeepSeek | none (needs `DEEPSEEK_API_KEY`) | none |

## Default per environment

| Environment | State | Source |
|---|---|---|
| Code default (unset) | off | `src/config/flags.ts:32` |
| `.env.example` | all eight `off` | `.env.example:27, 30, 35, 45, 60, 68, 71, 74` |
| Local flags-on build (`.e2e-ui-tmp`, port 3100) | all eight `on` | scratchpad env script; `PROGRESS.md`, Setup facts |
| Local flags-off build (`.e2e-ui-off`, port 3101) | all eight `off` | same |
| Unit tests | set per test with the `env` argument | `tests/unit/*` (9 files read `V2_*`) |
| Production (Vercel, mooko.app) | **unknown**: not read (production is out of bounds for this job). `docs/deployment.md:94-96` says the flags stay `off` until go-live | — |

## What each flag changes

Every page and handler that reads a flag, from `src` (file and line). "404" means the route calls
`notFound()` when the flag is off. Browser checks: Step 0 confirmed `/staff`, `/me` and `/o/…` return
404 on the flags-off build and 200 on the flags-on build; the rest is from the code and is checked page
by page in Steps 4-10.

### V2_EVENTS

- `/api/cron/tick`: 404 JSON when off (`app/api/cron/tick/route.ts:25`).
- `/super-admin/events`: 404 when off (`app/super-admin/events/page.tsx:48`).
- Super Admin chrome: the "Event deliveries" tab shows only when on (`app/super-admin/layout.tsx:73`,
  `features/super-admin/components/section-header.tsx:26`, `section-tabs.tsx:25`).
- Publishing: `publish` in the events engine does nothing when off (`lib/engines/events/index.ts:48`).
- Every other flag requires it, so with `EVENTS` off all V2 is off.

### V2_IDENTITY

- `/staff` (counter console): 404 when off (`app/staff/page.tsx:38`).
- `/dashboard/staff`: title "Team & devices" when on, "Team" when off (`app/dashboard/staff/page.tsx:20`);
  the devices and counter-PIN parts render only when on (`:41`).
- `/dashboard/settings`: the Team entry is relabelled "Team & devices" with hint "People, counter PINs
  and counter devices" when on (`app/dashboard/settings/page.tsx:45, 80, 94`).
- Server actions refuse when off (`features/identity/actions.ts`).

### V2_CUSTOMERS

- `/me` (guest wallet): 404 when off (`app/me/page.tsx:30`).
- `/api/whatsapp/webhook`: 404 for GET and POST when off (`app/api/whatsapp/webhook/route.ts:13, 21`).
- `/api/events`: page views are also recorded as guest visits only when `ANALYTICS` and `CUSTOMERS`
  are on (`app/api/events/route.ts:25`).
- `/privacy`: the guest-profile section and the WhatsApp processor line appear only when on
  (`app/privacy/page.tsx:16, 28, 35`), and the push, visits, orders and broadcasts parts need it too
  (`:19-22`).
- Server actions refuse when off (`features/customers/actions.ts`).

### V2_LOYALTY

- `/dashboard/loyalty`, `/dashboard/loyalty/scan`, `/me/card/[slug]`: 404 when off
  (`app/dashboard/loyalty/page.tsx:25`, `app/dashboard/loyalty/scan/page.tsx:16`,
  `app/me/card/[slug]/page.tsx:26`).
- `/b/[slug]` (guest page): the loyalty offer block loads only when on (`app/b/[slug]/page.tsx:60`).
- `/me`: the card list (wallet) loads only when on (`app/me/page.tsx:66`).
- `/staff`: the Loyalty tab appears only when on (`app/staff/page.tsx:82`).
- `/dashboard/analytics`: loyalty figures only when on (`app/dashboard/analytics/page.tsx:538`).
- `/dashboard/broadcasts`: with loyalty on it permanently redirects to
  `/dashboard/loyalty?tab=messages` (`app/dashboard/broadcasts/page.tsx:20`).
- Dashboard navigation: "Loyalty" item (`components/dashboard/nav-config.ts:41`,
  `dashboard-chrome.tsx:22`); it also hides "Broadcasts" (`nav-config.ts:49`).
- Camera permission header on `/staff` and `/dashboard` (`next.config.ts:59`).
- `/privacy`: loyalty section (`app/privacy/page.tsx:17`).

### V2_NOTIFICATIONS

- `/dashboard/loyalty`: the guest messages (notification templates) part only when on
  (`app/dashboard/loyalty/page.tsx:47`).
- `/dashboard/settings/account`: owner notification preferences only when `NOTIFICATIONS` and
  `ANALYTICS` are on (`app/dashboard/settings/account/page.tsx:86`).
- `/privacy`: the browser push processor line (`app/privacy/page.tsx:19, 30`).
- Push opt-in: `getPushPublicKey` returns a key only when the flag is on and the three VAPID values
  are set (`lib/engines/notification/index.ts:40-43`). `/me/card/[slug]` shows the opt-in once the
  guest has a stamp, a completed card or a reward (`app/me/card/[slug]/page.tsx:99, 184`);
  `/orders/[id]` shows it to a known guest after an order (`app/orders/[id]/page.tsx:47-62`).
- Server actions: `features/notifications/actions.ts`.

### V2_ANALYTICS

- `/dashboard/analytics`: guest and loyalty rollups (optionally per branch, `?branch=`) load only
  when on (`app/dashboard/analytics/page.tsx:107-116`); the V1 figures (`getAnalytics`) load either way.
- `/dashboard/loyalty`: results figures (`app/dashboard/loyalty/page.tsx:54`).
- `/dashboard/staff`: managers can be limited to branches, as staff already can
  (`app/dashboard/staff/page.tsx:68`, `features/team/components/team-list.tsx:43`).
- `/me/card/[slug]`: records a card visit after the response (`app/me/card/[slug]/page.tsx:58`).
- `/api/events` (with `CUSTOMERS`, above); `/privacy` visits line (`app/privacy/page.tsx:20`).

### V2_ORDERS

- `/o/[code]`, `/orders/[id]`, `/dashboard/orders`, `/dashboard/orders/tables`,
  `/dashboard/orders/tables/print`: 404 when off (`app/o/[code]/page.tsx:22`, `app/orders/[id]/page.tsx:20`,
  `app/dashboard/orders/page.tsx:19`, `app/dashboard/orders/tables/page.tsx:6`,
  `app/dashboard/orders/tables/print/page.tsx:8`).
- `/dashboard/qr`: the Tables section only when on (`app/dashboard/qr/page.tsx:296`);
  `/dashboard/qr/print` ignores the `tables` parameter when off (`app/dashboard/qr/print/page.tsx:16`).
- `/staff`: the Orders tab and live orders only when on (`app/staff/page.tsx:63`).
- `/dashboard/analytics`: order figures (`app/dashboard/analytics/page.tsx:121`).
- `/super-admin/plans`: the "tables" plan limit is editable only when on (`app/super-admin/plans/page.tsx:29`).
- Dashboard navigation: "Orders" item (`nav-config.ts:39`, `dashboard-chrome.tsx:23`).
- `/privacy`: orders section (`app/privacy/page.tsx:21`).

### V2_BROADCASTS

- `/dashboard/broadcasts`, `/u/[token]`: 404 when off (`app/dashboard/broadcasts/page.tsx:19`,
  `app/u/[token]/page.tsx:16`); `/api/unsubscribe/[token]`: 404 JSON when off
  (`app/api/unsubscribe/[token]/route.ts:14`).
- `/dashboard/loyalty`: the Messages tab's broadcast list (`app/dashboard/loyalty/page.tsx:53`).
- `/me/card/[slug]`: the "offers by email" switch (`app/me/card/[slug]/page.tsx:105`).
- `/orders/[id]`: the offers consent on the order status page (`app/orders/[id]/page.tsx:49`).
- `/super-admin/plans`: the "broadcasts per month" limit (`app/super-admin/plans/page.tsx:30`).
- Dashboard navigation: "Broadcasts" item, only while loyalty is off (`nav-config.ts:43-49`,
  `dashboard-chrome.tsx:24`).
- `/privacy`: broadcasts section (`app/privacy/page.tsx:22`).

## Known issues

- **Camera header ignores the flag rules.** `next.config.ts:59` compares `process.env.V2_LOYALTY === "on"`
  directly. `V2_LOYALTY=" on"` (stray space) turns loyalty on everywhere else but not the camera header;
  `V2_LOYALTY=on` with `V2_IDENTITY=off` turns loyalty off everywhere else but still allows the camera
  on `/staff` and `/dashboard`. The header is also computed when the build starts, not per request.
- **Prerendered pages keep the build's flag state.** Changing a flag in production needs a redeploy
  (the milestone docs say so: `docs/v2/M1-events.md:92`, `docs/v2/M3-identity.md:81`).
- **Production state unknown** to this document (not queried).
