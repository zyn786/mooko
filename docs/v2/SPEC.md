TapKaro V2 spec: engines
Dec 15, 2026 @Zuoyi
Overview
V2 adds table orders, loyalty, analytics, PIN login and notifications on six engines that share one event log. The existing loyalty, booking and rate-limiting engines are kept and refitted, not rewritten.
Decisions already made:
• Customer identity is a WhatsApp number. The customer verifies it by messaging TapKaro's WhatsApp number, so TapKaro sends and pays for no outbound message.
• Orders are placed in the app against a table tag. Staff mark an order paid at the counter. There are no online payments.
• Staff sign in with a name tile and a 4-digit PIN on a device the owner registered. Owners sign in with an email link or OTP.
• Everything ships on the web (PWA) first. The App Clip and proximity alerts follow later.
Feature from the V2 note
Engine
Phase
Table-linked in-app orders, live view in portal and mobile
Order
Now
Loyalty with owner-defined rules; name, WhatsApp, email and birthday for extra discounts
Identity, Loyalty
Now
Simple dashboard for owners and managers; wallet and order history for customers
Analytics, Loyalty, Order
Now
Better email system
Shared mailer, Notification
Now
4-digit code login for staff, email login for owners
Identity
Now
Web push for stamps, rewards and order status
Notification
Now
Broadcast notifications to existing customers
Notification
Next
"Stamp is waiting" alert when a customer is nearby
Native app with geofencing
Later
Table reservations
Order (separate flow)
Later
Engine contract
Every engine follows the same five rules, so a new feature means a new event and a config row, not new wiring.
1.  Each engine lives in lib/engines/<name> and exposes a small service API. Server actions and UI call only that API.
2.  Each engine owns its tables. No engine reads or writes another engine's tables.
3.  An engine changes another engine's state only by publishing an event. Read-only queries across engines go through the other engine's public API, never its tables.
4.  Behaviour is data. Loyalty rules, notification triggers and templates are config rows per business, not code.
5.  Providers (email, web push, WhatsApp) sit behind interfaces. Swapping one never touches an engine.
Shared infrastructure that is not an engine: the mailer, the rate limiter, and id and clock helpers. Auth emails go through the mailer directly, so tokens never enter the event log. Events carry no secrets, and every event handler is idempotent.
[widget]
Surfaces call engines through their APIs. Engines publish to the event log and subscribe from it, and Analytics reads only from it.
Event catalog
The catalog lists 25 events. Names read <subject>.<past-tense verb>, and payloads carry ids and numbers, never secrets. Every event also carries business_id, occurred_at and an idempotency key.
Event
Producer
Consumers
Key payload
owner.signed_up
Identity
Notification
user_id
staff.invited
Identity
Audit only
membership_id, role
staff.pin_locked
Identity
Notification
membership_id, device_id, locked_until
device.registered
Identity
Audit only
device_id, branch_id
device.revoked
Identity
Audit only
device_id
customer.created
Identity
Analytics
customer_id
customer.profile_updated
Identity
Loyalty
customer_id, fields
customer.verified
Identity
Loyalty, Analytics
customer_id
customer.merged
Identity
Loyalty, Order, Notification
from_customer_id, into_customer_id
customer.birthday
Scheduler
Loyalty, Notification
customer_id
consent.changed
Identity
Notification
customer_id, type, granted
visit.recorded
Web tap endpoint
Loyalty, Analytics
customer_id, branch_id, source (nfc or qr)
order.placed
Order
Notification, Analytics
order_id, table_id, branch_id, total, items
order.status_changed
Order
Notification, Analytics
order_id, from, to
order.paid
Order
Loyalty, Analytics
order_id, customer_id, total
order.cancelled
Order
Notification, Analytics
order_id, by
order.voided
Order
Loyalty, Analytics
order_id
stamp.earned
Loyalty
Notification, Analytics
card_id, stamps, required
reward.issued
Loyalty
Notification, Analytics
reward_id, program_id
reward.redeemed
Loyalty
Analytics
reward_id, branch_id, membership_id
card.completed
Loyalty
Analytics
card_id
subscription.plan_changed
Billing (V1 plans)
Identity
plan
analytics.weekly_digest_ready
Analytics
Notification
summary
schedule.daily and schedule.weekly
Scheduler
Loyalty, Analytics
date
Event engine
The event engine records every state change once and delivers it to each subscribing engine, retrying on failure. It is the only channel through which engines change one another's state.
Table
Holds
events
id (ULID), type, business_id, branch_id, actor, subject ids, payload JSON, schema_version, occurred_at, unique idempotency_key
event_deliveries
event_id, handler name, status (pending, done, failed, dead), attempts, next_attempt_at, last_error
• Publishing. An engine writes its state change and the event row in one database transaction (transactional outbox). One delivery row is created per subscribed handler in the same transaction.
• Delivery. After commit, an after-response hook tries delivery at once. A cron tick every minute retries anything pending, so a crashed request loses nothing.
• Handlers. Registered by name, for example subscribe('order.paid', 'loyalty.onOrderPaid', fn). Each handler is idempotent on the event id.
• Retries. Backoff of 1 minute, 5 minutes, 30 minutes, 2 hours and 12 hours. After the fifth failure the delivery is marked dead and appears on a platform admin page, where it can be replayed.
• Ordering. Not guaranteed across subjects. Where order matters, such as order status changes, handlers compare occurred_at before applying.
• Scheduler. The same cron tick emits schedule.daily per business at 00:05 local time and schedule.weekly on Monday at 07:00 local time. Each business has a time zone, defaulting to Asia/Karachi.
• Retention. Raw events are kept 13 months by default. The log doubles as the audit trail for logins, devices and PIN lockouts.
API: events.publish(tx, event), events.subscribe(type, handlerName, fn), events.drain(), events.replay(eventId, handlerName).
Identity engine
The identity engine answers who is acting and what they may do. It covers business users (owner, manager, staff), customers and registered devices.
Table
Holds
users
Owner and manager accounts: email, name, status
memberships
user or staff, business, optional branch, role (owner, manager, staff). One person can belong to several businesses.
sessions
session, device, expiry, revoked_at
login_tokens
hashed magic-link or OTP token, purpose, expiry, used_at
devices
registered counter tablets and phones: branch, label, hashed device secret, last_seen, revoked_at
staff_pins
membership_id, argon2id PIN hash, failed attempts, locked_until
customers
anonymous device id, name, WhatsApp number (E.164), verified_at, optional email, birthday (month and day only)
verification_requests
single-use code, status, 10-minute expiry
consents
type (push, WhatsApp marketing, profile data), granted_at, revoked_at, source
Business users
• Owners sign in with email and a magic link or OTP. Sessions last 30 days. Adding staff, registering a device or changing the plan needs a sign-in within the last 15 minutes.
• Staff have no email or account, only a name and a PIN. The owner adds them, and the invite checks the plan's team-member limit.
• Devices. An owner or manager signs in on the counter device and taps "Register this device". The server stores a hashed device secret in an httpOnly cookie.
• PIN login. The device shows staff name tiles. Staff tap a name and enter 4 digits. The PIN works only on a registered device in that branch. Five wrong tries lock the member for 15 minutes and alert the owner. Trivial PINs such as 0000 and 1234 are rejected. The rate limiter also covers each device.
• Staff sessions end after 30 minutes idle or at shift end. Staff can stamp, redeem and work orders, but cannot open settings or billing.
• Revoking a device ends every session on it.
Customers
A customer profile moves through four stages: anonymous (device cookie from the first tap), identified (name given), verified (WhatsApp confirmed), complete (optional email and birthday added).
WhatsApp verification:
1.  The customer taps "Verify on WhatsApp". The server creates a request with a random code and opens wa.me/<TapKaro number> with the code prefilled.
2.  The customer sends the message. The Meta webhook calls customers.completeVerificationFromInbound(number, text).
3.  The engine checks the webhook signature and message id, matches the code and checks expiry. It stores the number as verified, and the page confirms on screen by polling. No reply is sent.
4.  If the number already belongs to another customer, the two accounts merge. The engine emits customer.merged so Loyalty, Order and Notification move their records to the surviving customer.
Customers can earn stamps without verifying but must be verified to redeem a reward.
Permissions
One function, access.can(actor, action, resource), reads a role-permission table. Owner has everything in the business, manager has everything in their branch except billing, and staff can stamp, redeem and work orders.
API and events
Area
Calls
Auth
auth.requestLogin, auth.verifyLogin, auth.requireRecentAuth
Staff
staff.invite, staff.setPin, staff.loginWithPin
Devices
devices.register, devices.revoke
Customers
customers.getOrCreateFromTap, customers.updateProfile, customers.startWhatsappVerification, customers.merge
Consents
consents.grant, consents.revoke, consents.has
Emits: owner.signed_up, staff.invited, staff.pin_locked, device.registered, device.revoked, customer.created, customer.profile_updated, customer.verified, customer.merged, consent.changed. Consumes: subscription.plan_changed. It also provides customers.listBirthdays(date), which the scheduler calls on schedule.daily to emit customer.birthday.
Loyalty engine
The loyalty engine turns events into stamps and rewards using rules the owner configures. It starts from the loyalty engine already built, so milestone M0 audits that code against this design, mainly the ledger and idempotency.
Program templates
Owners pick a template and fill in numbers. There is no free-form rule builder.
• Stamp per visit.
• Stamp per paid order, with an optional minimum order amount.
• Buy X, get 1.
• Perks: a birthday-month reward and a bonus for a verified or complete profile. These are one-off rewards, not cards.
A program's config holds the trigger (visit or order_paid), stamps required, reward label or menu item, cooldown hours, daily cap, optional expiry days and optional branch scope.
Table
Holds
loyalty_programs
business, type, status, config JSON, version
loyalty_cards
one active card per customer per program, with a cached stamp count
loyalty_ledger
append-only entries (stamp earned, reward issued, reward redeemed, expired, adjustment, merged) with amount, actor and a unique source_event_id
rewards
short redeem code, status (available, redeemed, expired), redeem-by date, redeemed-by staff member and branch
The ledger is the source of truth. The card's count is a cache that can be rebuilt from it. The unique source_event_id makes every award idempotent, so a duplicate event or a double tap gives one stamp.
Evaluation pipeline
One transaction per incoming event:
1.  Find the business's active programs that match the trigger.
2.  Check the program's policy: cooldown, daily cap, branch scope.
3.  Write the ledger entry and update the card.
4.  If the threshold is reached, issue a reward and carry overflow stamps to the next card.
5.  Publish stamp.earned, reward.issued or card.completed.
Anti-abuse
• Paid orders stamp automatically, because staff marked them paid.
• Walk-in visits with no order need a staff PIN confirmation on a registered device. A tap alone never earns a stamp.
• Redemption needs the reward code on a registered device. The engine marks it redeemed in one conditional update (status must be available), so it works once.
• Customers can earn without verifying but must be WhatsApp-verified to redeem.
Edge cases
• Voided or refunded order: a compensating ledger entry reverses the stamp. A reward already redeemed is not clawed back.
• Account merge: on customer.merged, stamps move to the surviving card and any reward the combined total has earned is issued.
• Config changes apply to future stamps only. Issued rewards are never removed. If a threshold drops, the next stamp completes the card.
• Expiry: schedule.daily expires old stamps and rewards for programs that set an expiry.
• One stamp per paid order, not per item.
Views
The customer wallet is cross-business with the current café's card pinned first. Owners see template pickers with a live preview such as "After 8 stamps: free coffee".
API and events
Calls: programs.create, programs.update, programs.pause, programs.preview, wallet.get(customerId, businessId?), cards.getOrCreate, stamps.award (staff-confirmed), rewards.list, rewards.redeem(code, membershipId, deviceId).
Consumes: order.paid, order.voided, visit.recorded, customer.verified, customer.profile_updated, customer.birthday, customer.merged, schedule.daily. Emits: stamp.earned, reward.issued, reward.redeemed, card.completed.
Order engine
The order engine takes orders against a table tag, moves each through a fixed set of states, and streams them live to staff. Table reservations are a separate later flow. Milestone M0 checks the existing booking engine's table model so the order engine can reuse it where it fits.
Table
Holds
tables
branch_id, label, tag_code (unique, encoded in the table's QR or NFC tag), active
orders
business_id, branch_id, table_id, customer_id, status, total (minor units), currency, note, client_key (unique), placed_at, updated_at
order_items
order_id, menu_item_id, name and price snapshot, qty, note
order_status_history
order_id, from, to, actor, at
Customer flow
1.  The customer scans the table tag. The menu opens with the table already set.
2.  They fill a cart and place the order. No payment is taken.
3.  A live status page shows the order's state. The customer needs no account. The order attaches to their anonymous customer id.
Item names and prices are read from the menu catalogue's API at order time and stored as a snapshot, so later menu edits never change a past order.
States
The normal run is new, preparing, served, paid. Branches are listed below.
Transition
Who
Event
new to preparing
Staff
order.status_changed
preparing to served
Staff
order.status_changed
served to paid
Staff
order.paid (Loyalty adds the stamp)
new to cancelled
Customer or staff
order.cancelled
preparing to cancelled
Staff
order.cancelled
paid to voided
Manager
order.voided (Loyalty reverses the stamp)
Live view for managers
• Each branch has one live channel (server-sent events, with 5-second polling as a fallback). The portal and the mobile web view update from it.
• A new order triggers a sound alert in the portal and a web push to the branch's registered staff devices.
• An order still in new after 2 minutes (default) is highlighted so it is not missed.
Abuse controls
• The tag code is a per-table secret, so an order needs a real scan.
• At most 3 open orders per table (default) and the rate limiter applies per device.
• Placement is idempotent on client_key, so a double tap creates one order.
• Staff must accept a new order, so spam stays visible and unfulfilled.
• On customer.merged, orders move to the surviving customer.
API and events
Calls: orders.place(tableTag, items, clientKey), orders.get, orders.listLive(branchId), orders.advance(orderId, toStatus, actor), orders.cancel, orders.void, tables.create, tables.list, tables.printTags.
Consumes: customer.merged. Emits: order.placed, order.status_changed, order.paid, order.cancelled, order.voided.
Notification engine
The notification engine decides who gets which message on which channel, checks that they may receive it, and sends it through a provider. Web push and email ship now. WhatsApp and broadcasts come next.
Table
Holds
notification_templates
key, channel, locale, subject and body with variables
notification_rules
business_id (empty means platform default), event_type, template_key, channel, conditions JSON, enabled
push_subscriptions
owner (customer or membership), endpoint, keys, platform, revoked_at
notifications
recipient, channel, template_key, status (queued, sent, failed, suppressed), provider_message_id, event_id
Pipeline
1.  An event arrives and matching rules are found.
2.  The recipient is resolved.
3.  Consent and caps are checked.
4.  The template is rendered and sent through the channel's provider.
5.  The result is recorded. A 410 response from the push service revokes that subscription.
Rules shipped now
Event
Recipient
Channel
Class
order.placed
Branch manager and staff
Web push
Transactional
order.status_changed
Customer
Web push
Transactional
order.cancelled
Customer
Web push
Transactional
stamp.earned
Customer
Web push
Transactional
reward.issued
Customer
Web push
Transactional
stamp.earned with one stamp left
Customer
Web push
Engagement
customer.birthday
Customer
Web push
Engagement
staff.pin_locked
Owner
Email
Transactional
owner.signed_up
Owner
Email
Transactional
analytics.weekly_digest_ready
Owner
Email
Transactional
Transactional messages need only the person's push permission. Engagement messages also need the matching consent from consents.has. Engagement messages are capped at 2 per customer per business per week (default) and are never sent between 22:00 and 08:00 local time.
Channels
• Web push. Ask for permission after the first stamp or first order, never on page load. On iPhone, web push works only after the PWA is added to the home screen.
• Email. The shared mailer sends from TapKaro's own domain with SPF, DKIM and DMARC set up. The provider (Resend, Postmark or SES) sits behind an interface. Templates use React Email. Auth emails bypass this engine and use the mailer directly.
• WhatsApp. Later. WhatsApp marketing messages are billed per message by Meta, so owners get them as a Growth-plan feature with a monthly quota.
Next: broadcasts
An owner composes a message and picks a segment: visited in the last 30 days, not visited in 30 days, has a reward waiting, or birthday month. Segments are built through the Loyalty and Order read APIs. The weekly cap and a one-tap unsubscribe apply. A broadcasts table holds business_id, segment JSON, template, scheduled_at, status and sent and failed counts.
API and events
Calls: push.subscribe, push.unsubscribe, rules.list, rules.update, templates.preview.
Consumes: owner.signed_up, staff.pin_locked, order.placed, order.status_changed, order.cancelled, stamp.earned, reward.issued, customer.birthday, customer.merged, consent.changed, analytics.weekly_digest_ready. It emits no events in V2.
Analytics engine
The analytics engine turns events into daily rollups, and dashboards read only the rollups. The customer's own views (stamp progress, rewards, order history) come from the Loyalty and Order APIs, not from analytics.
Table
Holds
daily_business_metrics
business_id, branch_id, day, visits, unique_customers, new_customers, returning_customers, stamps_earned, rewards_issued, rewards_redeemed, cards_completed, orders_placed, orders_paid, revenue_paid
hourly_visits
business_id, branch_id, day, hour, visits
item_daily
business_id, day, menu_item_id, orders, qty
customer_stats
customer_id, business_id, first_seen, last_seen, visit_count (separates new from returning)
How rollups stay correct
• Handlers upsert counters, idempotent on the event id.
• Days are cut in the business's time zone, defaulting to Asia/Karachi.
• Revenue counts paid orders. A voided order is subtracted on the day of the void.
• On schedule.daily, the engine recomputes the previous two days from the events table and corrects any drift.
Dashboards
View
Shows
Owner, all branches
Visits, new vs returning, orders, revenue from paid orders, stamps earned, rewards redeemed, cards completed, peak hours by weekday and hour, top 5 items. 7-day and 30-day ranges with a branch filter.
Manager, one branch
Today's orders and visits, open orders, rewards redeemed today, plus the same ranges for the branch.
Dashboards show counts only. There is no customer list in V2.
Weekly digest
On schedule.weekly the engine builds last week's numbers per business and publishes analytics.weekly_digest_ready with counts only. The Notification engine emails it to the owner.
API and events
Calls: metrics.getBusiness(businessId, range, branchId?), metrics.getToday(branchId), metrics.getPeakHours, metrics.getTopItems.
Consumes: customer.created, customer.verified, visit.recorded, order.placed, order.status_changed, order.paid, order.cancelled, order.voided, stamp.earned, reward.issued, reward.redeemed, card.completed, schedule.daily, schedule.weekly. Emits: analytics.weekly_digest_ready.
Build order
The build runs in ten milestones, each depending on the ones before it. The four outside tasks listed after them take calendar time, so start them now.
1.  M0, audit. Review the existing loyalty, booking and rate-limiting code for the ledger, idempotency, the table model and rate-limiter reuse. The output is a short gap list.
2.  M1, event engine. Event and delivery tables, publish and subscribe, the cron tick, the scheduler and the dead-delivery admin page.
3.  M2, mailer. Sending domain, provider, and templates for login link, staff alert, welcome and weekly digest. Owner login needs it.
4.  M3, identity for business users. Owner login, sessions, memberships, access.can, device registration and staff PIN login.
5.  M4, customer identity. Anonymous customers, profile stages, WhatsApp verification, merge and consents.
6.  M5, loyalty refit. Ledger, event handlers, anti-abuse policies, redemption, perks and the owner template screen.
7.  M6, notifications. Web push, rules, templates, consent checks and caps.
8.  M7, analytics. Rollups, owner and manager dashboards, weekly digest.
9.  M8, orders. Tables and tags, the order states, the live view and alerts.
10.  M9, broadcasts (next). Segments, composer, caps and unsubscribe.
Each milestone is done when the engine's API has contract tests, every handler has an idempotency test (same event twice, one result), and the Identity milestones also test PIN lockout and device revocation.
Start now: outside tasks
Task
Needed for
Needed by
Set up the sending domain with SPF, DKIM and DMARC
Owner login emails
M2
Create a Meta Business account and a dedicated WhatsApp number on the Cloud API
Customer verification
M4
Get a counter tablet or phone at each pilot café
Staff PIN devices
M3
Order NFC tags and print QR stickers per table
Table orders
M8
Assumptions and open items
This spec assumes the points below. Change any of them and the affected engine section changes with it.
• Staff have a name and PIN only, with no email.
• A paid order earns one stamp, not one per item.
• Loyalty threshold changes apply to future stamps only.
• Birthdays are stored as month and day only.
• Each business has a time zone, defaulting to Asia/Karachi.
• Defaults to confirm: PIN lockout after 5 tries for 15 minutes, staff sessions end after 30 minutes idle, 2 engagement messages per customer per week, quiet hours 22:00 to 08:00, open-order highlight after 2 minutes, 3 open orders per table, 13 months of event retention.
• WhatsApp verification costs TapKaro nothing because the customer sends the first message and no reply goes out. Meta changes WhatsApp pricing, so check the current Pakistan rate card before pricing any plan that includes WhatsApp sends.
Open questions:
[ ] Which database and hosting run the event outbox and the cron tick? This decides the cron mechanism in M1.
[ ] Are table reservations needed in the pilot, or do they stay later?
[ ] Are WhatsApp broadcasts included in the Growth plan with a monthly quota, or passed through at cost?
[ ] Can the existing booking engine's table model be reused for orders? M0 answers this.
Sources: Meta, pricing on the WhatsApp Business Platform