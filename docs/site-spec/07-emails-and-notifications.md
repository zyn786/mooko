# Emails and notifications

Every email template, every push message, the toast catalogue and the unsubscribe flow. Branch
`v2-milestones`, 2026-12-18. **Nothing was sent**: emails were rendered by calling the pure template
functions with invented values (the fictional sample café "Lantern Lane Café", `src/components/marketing/sample.ts`)
and screenshotting the HTML offline (no web fonts load offline, so the system fallback font shows).
Scratchpad scripts: `render-emails.ts`, `render-emails2.ts`, `shoot-emails.mjs`, `toasts.mjs`.

## How email is sent

- **One mailer** for app email: `sendMail` (`src/lib/mailer/index.ts:32-42`), provider Resend
  (`src/lib/mailer/resend.ts`). With no `RESEND_API_KEY` it sends nothing and returns
  `{sent: false, reason: "not_configured"}` (`:15-18, 36`); callers then show a fallback (for example a
  link to share) instead of claiming success. From address: `RESEND_FROM_EMAIL` or the default
  `Mooko <hello@mooko.app>` (`:12, 40`).
- **Never sent to test addresses:** `@test.mooko.app`, `@t.mooko` and any `.invalid` address (counter
  staff hidden users) are skipped (`index.ts:20-26, 39`).
- **V1 callers** use `sendEmail` (`src/lib/email.ts`), a thin wrapper over the same mailer.
- **Sign-in email** is sent by Supabase Auth over SMTP with the template
  `supabase/templates/magic_link.html`, generated from `authSignInEmail` by `pnpm email:auth-templates`
  (`src/lib/mailer/templates.ts:22-41`). Locally Supabase delivers it to Mailpit (port 54324).
- **V2 notification email** (welcome, PIN lock, weekly digest, broadcasts) goes through the notification
  engine's rules (below), never straight from a page; auth email never goes through events (CLAUDE.md).

## Email templates

Two visual shells: the V2 layout `renderEmail` (`src/lib/mailer/layout.ts`: wordmark, white card, black
button, footer line) and the V1 billing shell `baseEmail` (`src/features/subscriptions/email-templates.ts:19-62`:
"MOOKO." wordmark with a lime dot, lime pill button, footer "Mooko · One tap. Everything connected."). The team
invite and the feedback alert use their own inline HTML.

| Template | Subject (exact) | Trigger | Recipient | Variables | Source | Screenshot |
|---|---|---|---|---|---|---|
| Sign-in code | "Your Mooko sign-in code" | `requestLoginCode` → Supabase `signInWithOtp` | the address typed on `/login` | `{{ .Token }}`, `{{ .SiteURL }}`, `{{ .TokenHash }}` (Supabase) | `src/lib/mailer/templates.ts:27-41` | [390](screenshots/emails/auth-sign-in/default-390.webp), [1440](screenshots/emails/auth-sign-in/default-1440.webp) |
| Team invite | "You've been invited to <restaurant> on Mooko" | owner invites a member (`features/team/actions.ts:54`); admin adds an owner or creates a restaurant (`features/super-admin/actions.ts:216, 297`) | the invitee | restaurant name, role, inviter name (or "The Mooko team") | `src/features/team/emails.ts:5-35` | [390](screenshots/emails/team-invite/default-390.webp), [1440](screenshots/emails/team-invite/default-1440.webp) |
| New feedback alert | "New <n>-star feedback for <restaurant>" | guest feedback submitted, if the restaurant's alert setting allows (all, or ratings below 4 only) | active owners and managers | rating, stars, message excerpt (240 chars); never guest contact details | `src/features/feedback/notify.ts:12-55` | not rendered: the HTML is built inside `notifyNewFeedback`, which reads the database and sends; there is no pure template function to call |
| Welcome | "Welcome to Mooko, <restaurant> is set up" | event `owner.signed_up`, rule `welcome` | the new owner (`actor`) | owner name (optional), restaurant name | `src/lib/mailer/templates.ts:44-64` | [390](screenshots/emails/welcome/default-390.webp), [1440](screenshots/emails/welcome/default-1440.webp) |
| Counter staff locked out | "<staff> is locked out at <restaurant>" | event `staff.pin_locked` (5th wrong PIN), rule `pin_locked` | owners | staff, device, branch, locked-until time (restaurant time zone), attempts | `src/lib/mailer/templates.ts:67-103` | [390](screenshots/emails/staff-locked/default-390.webp), [1440](screenshots/emails/staff-locked/default-1440.webp) |
| Weekly digest | "<restaurant>: <n> visits last week" | event `analytics.weekly_digest_ready` (Mondays), rule `weekly_digest`; owners can turn it off (`setWeeklyDigestAction`) | owners | visits, new and returning guests; paid orders and revenue with orders on; stamps and rewards with loyalty on; change vs last week | `src/lib/mailer/templates.ts:127-182` | [390](screenshots/emails/weekly-digest/default-390.webp), [1440](screenshots/emails/weekly-digest/default-1440.webp) |
| Broadcast | "<restaurant>: <title>" | an owner's broadcast reaches its send time (`/api/cron/tick`) | guests who gave this restaurant email-offers consent | restaurant, title, body, page path, unsubscribe URL | `src/lib/mailer/templates.ts:197-216` | [390](screenshots/emails/broadcast/default-390.webp), [1440](screenshots/emails/broadcast/default-1440.webp) |
| Trial reminder | "Your Mooko trial ends in <n> day(s)" | `/api/cron/subscriptions`, 10, 5 and 2 days before | the owner | restaurant, days, end date | `email-templates.ts:68-69, 94-103` | [390](screenshots/emails/billing-trial-reminder/default-390.webp), [1440](screenshots/emails/billing-trial-reminder/default-1440.webp) |
| Trial ended | "Your Mooko trial has ended" | same job, after the trial ends | owner | restaurant | `:70-71, 104-110` | [390](screenshots/emails/billing-trial-expired/default-390.webp), [1440](screenshots/emails/billing-trial-expired/default-1440.webp) |
| Renewal reminder | "Your Mooko subscription renews in <n> day(s)" | same job, 7 and 3 days before | owner | restaurant, days, end date | `:72-73, 111-117` | [390](screenshots/emails/billing-paid-reminder/default-390.webp), [1440](screenshots/emails/billing-paid-reminder/default-1440.webp) |
| Subscription expired | "Your Mooko subscription has expired" | same job, after the period ends | owner | restaurant | `:74-75, 118-124` | [390](screenshots/emails/billing-subscription-expired/default-390.webp), [1440](screenshots/emails/billing-subscription-expired/default-1440.webp) |
| Payment received | "We received your payment details" | owner submits payment proof (`features/subscriptions/actions.ts:79`) | owner | reference, amount | `:76-77, 125-134` | [390](screenshots/emails/billing-payment-submitted/default-390.webp), [1440](screenshots/emails/billing-payment-submitted/default-1440.webp) |
| Payment approved | "Your Mooko subscription is active 🎉" | admin approves (`admin-actions.ts:56`) | owner | plan, restaurant | `:78-79, 135-140` | [390](screenshots/emails/billing-payment-approved/default-390.webp), [1440](screenshots/emails/billing-payment-approved/default-1440.webp) |
| Payment rejected | "Update on your Mooko payment" | admin rejects (`admin-actions.ts:66`) | owner | reason, restaurant | `:80-81, 141-147` | [390](screenshots/emails/billing-payment-rejected/default-390.webp), [1440](screenshots/emails/billing-payment-rejected/default-1440.webp) |
| Subscription activated | "Your Mooko subscription is active" | admin sets a subscription (`admin-actions.ts:77`) | owner | plan, until, restaurant | `:82-83, 148-153` | [390](screenshots/emails/billing-subscription-activated/default-390.webp), [1440](screenshots/emails/billing-subscription-activated/default-1440.webp) |
| Subscription renewed | "Your Mooko subscription was renewed" | approval of a renewal | owner | plan, paid-through date | `:84-85, 154-163` | [390](screenshots/emails/billing-subscription-renewed/default-390.webp), [1440](screenshots/emails/billing-subscription-renewed/default-1440.webp) |
| Payment to verify (admin) | "Payment to verify: <restaurant>" | owner submits payment proof | Super Admins | restaurant, plan, amount, reference, link to the payment | `:86-87, 164-175` | [390](screenshots/emails/billing-admin-payment-submitted/default-390.webp), [1440](screenshots/emails/billing-admin-payment-submitted/default-1440.webp) |

Billing emails are deduplicated per restaurant and key (period end date or payment id) by
`notifyRestaurantOwner` (`src/features/subscriptions/notify.ts:12`, table `subscription_notifications`).
Billing dates are formatted in `Asia/Karachi` (`email-templates.ts:64`).

## Notification engine (V2)

Behaviour is data: **rules** (`public.notification_rules`) say which event sends which template to whom on
which channel; **templates** (`public.notification_templates`) hold push titles and bodies with
`{{variable}}` slots. Values below are the rows in the local database (seeded by the migrations).

### Rules

| Rule | Event | Template | Channel | Recipient | Class | Conditions | Owner can turn off |
|---|---|---|---|---|---|---|---|
| `welcome` | `owner.signed_up` | welcome | email | actor | transactional | — | no |
| `pin_locked` | `staff.pin_locked` | pin_locked | email | owners | transactional | — | no |
| `weekly_digest` | `analytics.weekly_digest_ready` | weekly_digest | email | owners | transactional | — | no (owners opt out in their account settings) |
| `order_placed` | `order.placed` | order_new | push | devices (the branch's counter devices) | transactional | — | no |
| `order_preparing` | `order.status_changed` | order_preparing | push | customer | transactional | kind preparing | no |
| `order_served` | `order.status_changed` | order_served | push | customer | transactional | kind served | no |
| `order_cancelled` | `order.cancelled` | order_cancelled | push | customer | transactional | kind staff or user | no |
| `stamp_earned` | `stamp.earned` | stamp_earned | push | customer | transactional | at least 1 stamp left (priority 20) | yes |
| `stamp_one_left` | `stamp.earned` | stamp_one_left | push | customer | engagement | exactly 1 stamp left | yes |
| `reward_ready` | `reward.issued` | reward_ready | push | customer | transactional | stamp card or profile perk | yes |
| `birthday_treat` | `reward.issued` | birthday_treat | push | customer | engagement | birthday perk | yes |

### Push templates (English)

| Key | Title | Body |
|---|---|---|
| `order_new` | "New order #{{ticket}} · {{table}}" | "{{items}} items · {{total}}. Tap to open the orders." |
| `order_preparing` | "{{restaurant}}" | "Your order #{{ticket}} is being prepared." |
| `order_served` | "{{restaurant}}" | "Your order #{{ticket}} is on its way." |
| `order_cancelled` | "{{restaurant}}" | "Your order #{{ticket}} was cancelled. Please ask the staff." |
| `stamp_earned` | "{{restaurant}}" | "Stamp added: {{stamps}} of {{required}}. {{left}} more for {{reward}}." |
| `stamp_one_left` | "{{restaurant}}" | "One more stamp and {{reward}} is yours." |
| `reward_ready` | "{{restaurant}}" | "Your reward is ready: {{reward}}. Show your card at the counter." |
| `birthday_treat` | "Happy birthday from {{restaurant}}" | "{{reward}} is waiting for you. Show your card at the counter." |
| broadcast (no row) | "<restaurant> · <owner's title>" | the owner's message (`src/lib/engines/notification/pipeline.ts:359-363`) |

### Delivery rules

- **Engagement** messages wait out quiet hours, 22:00-08:00 in the restaurant's time zone
  (`src/lib/engines/notification/core.ts:7-9, 75-86`), and a guest gets at most **2 engagement
  messages a week** (`ENGAGEMENT_WEEKLY_CAP`, `core.ts:6`). Transactional messages go at once.
- Push uses Web Push with the VAPID keys (`push.ts`), TTL 24 hours (`core.ts:11`), tag
  `<rule>:<restaurant>` or `<rule>:<event id>` so a newer message replaces an older one
  (`pipeline.ts:151, 259`); a send is tried at most 5 times (`pipeline.ts:27`).
- Push consent: stamps and rewards need only the browser permission; offers and engagement need the
  guest's per-restaurant consent (`features/notifications/components/push-opt-in.tsx` comment).
- **The service worker** shows the notification: title (≤ 120 chars, default "Mooko"), body (≤ 300 chars),
  icon and badge `/icons/icon-192.png`, and a "Stop offers" action only on broadcasts (`public/sw.js:179-201`).
  A tap focuses an open window on the target path or opens one (`:225-234`).

### In-app messages

The app has no notification inbox. In-app signals are the dashboard feedback badge and bell
(`04-navigation.md`), the order board's chime (`mooko:orders:sound`, off by default) and toasts (below).

## Unsubscribe flow (V2 broadcasts)

1. Every broadcast message has its own id; that id is the unsubscribe token (`templates.ts:184-191`).
2. **Email:** the footer link "Stop offers from <restaurant>" opens `/u/<id>`; mail apps that support
   one-click unsubscribe POST to `/api/unsubscribe/<id>`: the email carries `List-Unsubscribe` and
   `List-Unsubscribe-Post: List-Unsubscribe=One-Click` headers (RFC 8058, `pipeline.ts:379`).
3. **Push:** the "Stop offers" action POSTs to `/api/unsubscribe/<id>` from the service worker, then shows
   "Offers stopped" with "You won't get offers from <restaurant> as notifications any more." (opens `/me`)
   or "Couldn't stop offers" / "Open the message and try again." (`public/sw.js:206-223`).
4. **The page** `/u/[token]` (title "Stop offers", not indexed) asks "Stop offers from <restaurant>?" with a
   confirm button; an unknown token shows "This unsubscribe link isn't valid. You can turn offers off on your
   loyalty card or order page." (`src/app/u/[token]/page.tsx`). A GET of the API path redirects to this page
   (303) so link scanners never unsubscribe anyone (`src/app/api/unsubscribe/[token]/route.ts:25-28`).
5. The POST revokes that channel's consent for that restaurant only; profile, stamps and rewards stay.
   Limit 60 per hour per IP; 404 for unknown tokens or with `V2_BROADCASTS` off.
6. Guests can also switch offers off on `/me/card/[slug]` ("offers by email" switch) and the order page.

## Toasts

Host: Sonner, mounted once in the root layout at **top centre** (`src/app/layout.tsx:62`), light theme, icons
circle-check (success), info, triangle-alert (warning), octagon-x (error), spinning loader (loading)
(`src/components/ui/sonner.tsx`). Colours come from the popover and border tokens.

170 toast calls: 83 success, 85 error, 1 info, 1 plain. Only 19 have fixed text in the component;
the rest show the `message` or `error` string the server action returned, documented with each action on its
page. Rows are in file order.

| Kind | Text | Description | Where |
|---|---|---|---|
| default | "A new version of Mooko is available." |  | `components/pwa/service-worker.tsx:34` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/access-points/components/access-point-card.tsx:61` |
| error | `result.error` (from the action's result) |  | `features/access-points/components/access-point-card.tsx:62` |
| success | `result.message ?? "Removed."` (from the action's result) |  | `features/access-points/components/access-point-card.tsx:69` |
| error | `result.error` (from the action's result) |  | `features/access-points/components/access-point-card.tsx:70` |
| success | `result.message ?? "Created."` (from the action's result) |  | `features/access-points/components/create-dialog.tsx:52` |
| error | `result.error` (from the action's result) |  | `features/access-points/components/create-dialog.tsx:57` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/branches/components/branch-dialog.tsx:41` |
| error | `result.error` (from the action's result) |  | `features/branches/components/branch-dialog.tsx:46` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/branches/components/branch-list.tsx:42` |
| error | `result.error` (from the action's result) |  | `features/branches/components/branch-list.tsx:43` |
| success | `result.message ?? "Branch removed."` (from the action's result) |  | `features/branches/components/branch-list.tsx:50` |
| error | `result.error` (from the action's result) |  | `features/branches/components/branch-list.tsx:51` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/brand-page/components/brand-page-editor.tsx:80` |
| error | `result.error` (from the action's result) |  | `features/brand-page/components/brand-page-editor.tsx:81` |
| error | `result.error` (from the action's result) |  | `features/broadcasts/components/broadcast-composer.tsx:100` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/broadcasts/components/broadcast-composer.tsx:103` |
| success | `result.message ?? "Cancelled."` (from the action's result) |  | `features/broadcasts/components/cancel-broadcast-button.tsx:26` |
| error | `result.error` (from the action's result) |  | `features/broadcasts/components/cancel-broadcast-button.tsx:27` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/broadcasts/components/email-offers.tsx:30` |
| error | `result.error` (from the action's result) |  | `features/broadcasts/components/email-offers.tsx:31` |
| error | `result.error` (from the action's result) |  | `features/customers/components/create-profile-card.tsx:38` |
| success | `result.message ?? "Deleted."` (from the action's result) |  | `features/customers/components/delete-profile-button.tsx:45` |
| error | `result.error` (from the action's result) |  | `features/customers/components/delete-profile-button.tsx:46` |
| error | `result.error` (from the action's result) |  | `features/customers/components/profile-form.tsx:46` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/customers/components/profile-form.tsx:50` |
| success | "WhatsApp number verified." |  | `features/customers/components/whatsapp-verify.tsx:35` |
| error | `result.ok ? "Please try again." : result.error` (from the action's result) |  | `features/customers/components/whatsapp-verify.tsx:56` |
| success | `r.message ?? "Queued."` (from the action's result) |  | `features/events/components/replay-button.tsx:21` |
| error | `r.error` (from the action's result) |  | `features/events/components/replay-button.tsx:22` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/feedback/components/feedback-alerts.tsx:34` |
| error | `result.error` (from the action's result) |  | `features/feedback/components/feedback-alerts.tsx:37` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/feedback/components/feedback-card.tsx:65` |
| error | `result.error` (from the action's result) |  | `features/feedback/components/feedback-card.tsx:66` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/feedback/components/mark-all-reviewed.tsx:21` |
| error | `result.error` (from the action's result) |  | `features/feedback/components/mark-all-reviewed.tsx:22` |
| error | `result.error` (from the action's result) |  | `features/identity/components/add-counter-staff-dialog.tsx:58` |
| success | `result.message ?? "Added."` (from the action's result) |  | `features/identity/components/add-counter-staff-dialog.tsx:61` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/identity/components/counter-staff-list.tsx:58` |
| error | `result.error ?? "Something went wrong."` (from the action's result) |  | `features/identity/components/counter-staff-list.tsx:59` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/identity/components/counter-staff-list.tsx:140` |
| error | `result.error` (from the action's result) |  | `features/identity/components/counter-staff-list.tsx:144` |
| success | `result.message ?? "Removed."` (from the action's result) |  | `features/identity/components/device-list.tsx:42` |
| error | `result.error` (from the action's result) |  | `features/identity/components/device-list.tsx:43` |
| success | `result.message ?? "Shift ended."` (from the action's result) |  | `features/identity/components/end-shift-button.tsx:22` |
| error | `result.error` (from the action's result) |  | `features/identity/components/end-shift-button.tsx:23` |
| error | `result.error` (from the action's result) |  | `features/identity/components/recent-auth-notice.tsx:20` |
| error | `result.error` (from the action's result) |  | `features/identity/components/register-device-form.tsx:33` |
| success | `result.message ?? "Registered."` (from the action's result) |  | `features/identity/components/register-device-form.tsx:37` |
| error | `result.error` (from the action's result) |  | `features/loyalty/components/counter-loyalty.tsx:68` |
| success | `result.message ?? "Stamp added."` (from the action's result) |  | `features/loyalty/components/counter-loyalty.tsx:71` |
| error | `result.error` (from the action's result) |  | `features/loyalty/components/counter-loyalty.tsx:83` |
| success | `result.message ?? "Redeemed."` (from the action's result) |  | `features/loyalty/components/counter-loyalty.tsx:86` |
| error | `result.error` (from the action's result) |  | `features/loyalty/components/join-card-button.tsx:19` |
| success | `result.message ?? "You're in."` (from the action's result) |  | `features/loyalty/components/join-card-button.tsx:20` |
| error | `result.error` (from the action's result) |  | `features/loyalty/components/perk-form.tsx:53` |
| success | `next === "active" ? "Saved. It's on." : "Turned off."` (from the action's result) |  | `features/loyalty/components/perk-form.tsx:58` |
| error | `result.error` (from the action's result) |  | `features/loyalty/components/stamp-card-form.tsx:60` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/loyalty/components/stamp-card-form.tsx:65` |
| success | `result.message ?? "Added to your menu."` (from the action's result) |  | `features/menu-import/components/menu-scan-dialog.tsx:133` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/menu/components/availability-board.tsx:85` |
| error | `result.error` (from the action's result) |  | `features/menu/components/availability-board.tsx:87` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/menu/components/category-dialog.tsx:124` |
| error | `result.error` (from the action's result) |  | `features/menu/components/category-dialog.tsx:136` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/menu/components/item-dialog.tsx:577` |
| success | "Added ${name.trim()}. Add the next one." |  | `features/menu/components/item-dialog.tsx:580` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/menu/components/item-dialog.tsx:584` |
| error | `result.error` (from the action's result) |  | `features/menu/components/item-dialog.tsx:593` |
| error | `result.error ?? "Something went wrong."` (from the action's result) |  | `features/menu/components/menu-editor.tsx:254` |
| success | `result.message` (from the action's result) |  | `features/menu/components/menu-editor.tsx:255` |
| error | `result.error` (from the action's result) |  | `features/menu/components/menu-editor.tsx:267` |
| error | `result.error` (from the action's result) |  | `features/menu/components/menu-editor.tsx:290` |
| success | `result.message` (from the action's result) |  | `features/menu/components/menu-editor.tsx:291` |
| error | "${plural(failed, "item", "items")} couldn't be updated. Try again." |  | `features/menu/components/menu-editor.tsx:336` |
| success | "${plural(items.length, "item", "items")} marked ${value ? "available" : "sold out"}." |  | `features/menu/components/menu-editor.tsx:338` |
| error | `result.error` (from the action's result) |  | `features/menu/components/menu-editor.tsx:359` |
| success | "${plural(changed.length, "item", "items")} in ${category.name} marked ${to ? "available" : "sold out"}." |  | `features/menu/components/menu-editor.tsx:362` |
| error | "Couldn't move everything back. Check the menu and try again." |  | `features/menu/components/menu-editor.tsx:406` |
| error | `result.error ?? "Couldn't move the items. Try again."` (from the action's result) |  | `features/menu/components/menu-editor.tsx:411` |
| success | "${plural(items.length, "item", "items")} moved to ${name}." |  | `features/menu/components/menu-editor.tsx:417` |
| error | "${plural(failed, "item", "items")} couldn't be deleted. Try again." |  | `features/menu/components/menu-editor.tsx:430` |
| success | "${plural(items.length, "item", "items")} deleted." |  | `features/menu/components/menu-editor.tsx:431` |
| info | "Those items are already sold out." |  | `features/menu/components/menu-editor.tsx:686` |
| error | `result.error ?? "Couldn't update. Try again."` (from the action's result) |  | `features/menu/components/menu-editor.tsx:1188` |
| success | `next ? '${item.name} is available again.' : '${item.name} marked sold out.'` (from the action's result) |  | `features/menu/components/menu-editor.tsx:1190` |
| error | `result.error` (from the action's result) |  | `features/notifications/components/guest-messages.tsx:32` |
| error | `result.error` (from the action's result) |  | `features/notifications/components/push-opt-in.tsx:85` |
| success | `result.message ?? "Notifications are on."` (from the action's result) |  | `features/notifications/components/push-opt-in.tsx:89` |
| error | "This browser couldn't turn on notifications." |  | `features/notifications/components/push-opt-in.tsx:91` |
| error | `result.error` (from the action's result) |  | `features/notifications/components/push-opt-in.tsx:100` |
| success | `result.message ?? "Notifications are off."` (from the action's result) |  | `features/notifications/components/push-opt-in.tsx:109` |
| error | `result.error` (from the action's result) |  | `features/notifications/components/push-opt-in.tsx:115` |
| error | `result.error` (from the action's result) |  | `features/notifications/components/weekly-digest-switch.tsx:45` |
| error | `result.error` (from the action's result) |  | `features/orders/components/counter-alerts.tsx:47` |
| success | `result.message ?? "Alerts are on."` (from the action's result) |  | `features/orders/components/counter-alerts.tsx:51` |
| error | "This browser couldn't turn on alerts." |  | `features/orders/components/counter-alerts.tsx:53` |
| error | `result.error` (from the action's result) |  | `features/orders/components/counter-alerts.tsx:62` |
| success | `result.message ?? "Alerts are off."` (from the action's result) |  | `features/orders/components/counter-alerts.tsx:66` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/orders/components/order-board.tsx:123` |
| error | `result.error` (from the action's result) |  | `features/orders/components/order-board.tsx:124` |
| success | `result.message ?? "Voided."` (from the action's result) |  | `features/orders/components/order-board.tsx:319` |
| error | `result.error` (from the action's result) |  | `features/orders/components/order-board.tsx:320` |
| error | `result.error` (from the action's result) |  | `features/orders/components/order-status.tsx:148` |
| success | `result.message ?? "Order cancelled."` (from the action's result) |  | `features/orders/components/order-status.tsx:151` |
| error | `result.ok ? "Something went wrong. Please try again." : result.error` (from the action's result) |  | `features/orders/components/table-order.tsx:83` |
| success | "Added ${item.name}." |  | `features/orders/components/table-order.tsx:129` |
| success | `result.message ?? "Table added."` (from the action's result) |  | `features/orders/components/tables-manager.tsx:60` |
| error | `result.fieldErrors?.label ?? result.error` (from the action's result) |  | `features/orders/components/tables-manager.tsx:128` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/orders/components/tables-manager.tsx:130` |
| error | `result.error` (from the action's result) |  | `features/orders/components/tables-manager.tsx:238` |
| success | `result.message ?? "Table deleted."` (from the action's result) |  | `features/orders/components/tables-manager.tsx:240` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/public-page/components/hours-form.tsx:35` |
| error | `result.error` (from the action's result) |  | `features/public-page/components/hours-form.tsx:36` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/public-page/components/sections-form.tsx:19` |
| error | `result.error` (from the action's result) |  | `features/public-page/components/sections-form.tsx:20` |
| success | "Link copied" |  | `features/public-page/components/share-button.tsx:33` |
| error | "Couldn't copy the link. Copy it from the address bar." |  | `features/public-page/components/share-button.tsx:35` |
| error | `result.error` (from the action's result) |  | `features/public-page/components/socials-form.tsx:56` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/public-page/components/socials-form.tsx:61` |
| error | "Check the highlighted links." |  | `features/public-page/components/socials-form.tsx:64` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/public-page/components/wifi-form.tsx:29` |
| error | `result.error` (from the action's result) |  | `features/public-page/components/wifi-form.tsx:31` |
| success | `result.message ?? "Removed."` (from the action's result) |  | `features/public-page/components/wifi-form.tsx:40` |
| error | `result.error` (from the action's result) |  | `features/public-page/components/wifi-form.tsx:43` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/restaurants/components/profile-form.tsx:43` |
| error | `result.error` (from the action's result) |  | `features/restaurants/components/profile-form.tsx:49` |
| success | `res.message` (from the action's result) |  | `features/restaurants/components/publish-card.tsx:37` |
| error | `res.error` (from the action's result) |  | `features/restaurants/components/publish-card.tsx:38` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/settings/components/account-form.tsx:23` |
| error | `result.error` (from the action's result) |  | `features/settings/components/account-form.tsx:24` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/settings/components/time-zone-form.tsx:60` |
| error | `result.error` (from the action's result) |  | `features/settings/components/time-zone-form.tsx:61` |
| success | `result.message ?? "Payment submitted."` (from the action's result) |  | `features/subscriptions/components/billing-client.tsx:186` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/subscriptions/components/payment-method-card.tsx:41` |
| error | `result.error` (from the action's result) |  | `features/subscriptions/components/payment-method-card.tsx:43` |
| success | `result.message ?? "Removed."` (from the action's result) |  | `features/subscriptions/components/payment-method-card.tsx:51` |
| error | `result.error` (from the action's result) |  | `features/subscriptions/components/payment-method-card.tsx:52` |
| success | `result.message ?? "Done."` (from the action's result) |  | `features/subscriptions/components/payment-review-panel.tsx:30` |
| success | `result.message ?? "Marked."` (from the action's result) |  | `features/subscriptions/components/payment-review-panel.tsx:39` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/subscriptions/components/payment-review-panel.tsx:48` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/super-admin/components/admin-users.tsx:19` |
| error | `result.error` (from the action's result) |  | `features/super-admin/components/admin-users.tsx:22` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/super-admin/components/admin-users.tsx:61` |
| error | `result.error` (from the action's result) |  | `features/super-admin/components/admin-users.tsx:62` |
| error | `result.error` (from the action's result) |  | `features/super-admin/components/catalog-editors.tsx:54` |
| success | "${categories[index]!.name} moved ${dir < 0 ? "up" : "down"}." |  | `features/super-admin/components/catalog-editors.tsx:58` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/super-admin/components/catalog-editors.tsx:182` |
| error | `result.error` (from the action's result) |  | `features/super-admin/components/catalog-editors.tsx:189` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/super-admin/components/catalog-editors.tsx:289` |
| error | `result.error` (from the action's result) |  | `features/super-admin/components/catalog-editors.tsx:290` |
| success | `r.message ?? "Saved."` (from the action's result) |  | `features/super-admin/components/contact-actions.tsx:21` |
| error | `r.error` (from the action's result) |  | `features/super-admin/components/contact-actions.tsx:22` |
| error | `result.error` (from the action's result) |  | `features/super-admin/components/create-restaurant-form.tsx:43` |
| success | `result.message ?? "Created."` (from the action's result) |  | `features/super-admin/components/create-restaurant-form.tsx:46` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/super-admin/components/restaurant-admin-panels.tsx:65` |
| error | `result.error` (from the action's result) |  | `features/super-admin/components/restaurant-admin-panels.tsx:66` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/super-admin/components/restaurant-admin-panels.tsx:182` |
| error | `result.error` (from the action's result) |  | `features/super-admin/components/restaurant-admin-panels.tsx:183` |
| success | `result.message ?? "Trial extended."` (from the action's result) |  | `features/super-admin/components/restaurant-admin-panels.tsx:205` |
| error | `result.error` (from the action's result) |  | `features/super-admin/components/restaurant-admin-panels.tsx:209` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/super-admin/components/restaurant-admin-panels.tsx:246` |
| error | `result.error` (from the action's result) |  | `features/super-admin/components/restaurant-admin-panels.tsx:251` |
| success | "${name}: ${to}" |  | `features/super-admin/components/status-actions.tsx:51` |
| error | `result.error` (from the action's result) |  | `features/super-admin/components/status-actions.tsx:52` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/team/components/branches-dialog.tsx:48` |
| error | `result.error` (from the action's result) |  | `features/team/components/branches-dialog.tsx:50` |
| error | `result.error` (from the action's result) |  | `features/team/components/invite-dialog.tsx:57` |
| success | `result.message ?? "Invited."` (from the action's result) |  | `features/team/components/invite-dialog.tsx:60` |
| success | `result.message ?? "Saved."` (from the action's result) |  | `features/team/components/team-list.tsx:48` |
| error | `result.error ?? "Something went wrong."` (from the action's result) |  | `features/team/components/team-list.tsx:49` |

## Known issues

- **Feedback alert points to a moved page.** Its footer says "Change these emails in Settings → Notifications."
  (`src/features/feedback/notify.ts`), but `/dashboard/settings/notifications` now redirects to
  `/dashboard/profile?tab=hours` (`next.config.ts`); the alert switches now sit on the Feedback page
  (`src/app/dashboard/feedback/page.tsx`, `features/feedback/components/feedback-alerts.tsx`, saved by
  `saveFeedbackAlerts` in `src/features/settings/actions.ts`).
- **Three email looks.** V2 layout, V1 billing shell (with grey `#70756D` and background `#F8F9F6`, which are not
  brand tokens) and inline invite/feedback HTML (wordmark written as "mooko").
- **Two default app URLs.** `templates.ts:12` falls back to `https://www.mooko.app`, `email-templates.ts:4` to
  `https://mooko.app` when `NEXT_PUBLIC_APP_URL` is unset.
- **"Payment approved" subject has an emoji** ("🎉"); no other subject does.
