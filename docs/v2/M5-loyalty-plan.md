# V2 milestone M5: loyalty — plan (draft, waiting for owner answers)

_2026-12-16. Spec: `docs/v2/SPEC.md` → Loyalty engine. M0 found no loyalty code: this is a new
build. Ledger name is `loyalty_transactions` (CLAUDE.md wins over the spec's `loyalty_ledger`)._

## Scope

Behind a new flag `V2_LOYALTY` (needs `V2_EVENTS`, `V2_IDENTITY` for the counter and
`V2_CUSTOMERS` for customers).

- Owner screen: Dashboard → Loyalty. Pick a template, fill in numbers, live preview ("After 8
  stamps: free coffee"), activate, pause. Perks switched on separately.
- Guest page `/b/<slug>`: a loyalty card block when the restaurant has an active program. "Join"
  creates the guest's profile (the opt-in from M4) and the card in one tap.
- Wallet: `/me` lists the guest's cards, the current restaurant first; each card shows stamps,
  rewards and a short code for the counter. No shared balance between restaurants.
- Counter `/staff`: "Customer code" box. A stamp code adds a stamp; a reward code redeems.
- Handlers: `customer.verified` (profile bonus), `customer.birthday` (birthday reward),
  `customer.merged` (move stamps), `schedule.daily` (expiry; identity publishes
  `customer.birthday`).

Not in M5: the per-paid-order template and the `order.paid` / `order.voided` handlers (M8, when
orders exist), reward notifications (M6), loyalty analytics (M7).

## Tables (Loyalty engine)

| Table | Holds |
|---|---|
| `loyalty_programs` | restaurant, kind (`stamp_card`, `perk_birthday`, `perk_profile`), status (draft, active, paused), config JSON (stamps required, reward label, cooldown hours, daily cap, expiry days, branch scope), version |
| `loyalty_cards` | one active card per customer per program, cached stamp count, last stamp time |
| `loyalty_transactions` | append-only ledger: stamp_earned, reward_issued, reward_redeemed, expired, adjustment, merged_in/out; amount, actor, branch, unique `source_event_id`, unique `idempotency_key`, `reverses_id` |
| `loyalty_rewards` | short redeem code (hashed), status (available, redeemed, expired), redeem-by date, redeemed-by member, device and branch |
| `loyalty_counter_codes` | short-lived stamp codes a customer shows at the counter (hashed, 5 minutes, single use) |

The card's count is a cache; a check function rebuilds it from the ledger in the SQL tests.

## Flows

- **Stamp:** customer opens their card and gets a 6-character code (5 minutes, single use).
  Staff type it on the counter and confirm. One RPC checks the PIN session and registered device
  (`app.can(..., 'loyalty.stamp')`), cooldown, daily cap and branch scope, writes the ledger and
  the card, issues a reward when the threshold is reached (overflow carries to the next card),
  and publishes `stamp.earned` / `card.completed` / `reward.issued`. A tap alone never stamps.
- **Redeem:** the reward's own code typed on the counter; one conditional update (status must be
  available) so it works once; the customer must be WhatsApp-verified (identity's public SQL
  function). Publishes `reward.redeemed`.
- **Perks:** profile bonus once per customer per restaurant when they verify (and already hold a
  card there); birthday reward on the first day of the birth month, valid until month end, once
  a year.
- **Merge:** stamps and open rewards move to the surviving customer's card; rewards the combined
  total earns are issued.
- **Expiry:** a card's stamps reset after N days without a stamp (if the program sets expiry);
  rewards expire after their redeem-by date. Daily, Asia/Karachi day boundaries.
- **Config changes** apply to future stamps; issued rewards stay; if the threshold drops, the
  next stamp completes the card.
- **Defaults:** one active stamp card per restaurant (plus perks), cooldown 4 hours, 1 stamp a
  day, no expiry.

## Owner answers 2026-12-16

1. **Counter + dashboard.** Stamps and redemptions on `/staff` (PIN session, registered device)
   and also by owners and managers from the dashboard on any device (they pick the branch).
   Every ledger row records who did it and, on the counter, which device.
2. **QR scanned by camera.** The customer's card shows a QR of the short-lived code; the counter
   or dashboard scans it with the device camera. The 6-character code stays printed under the QR
   so staff can type it when the camera is unavailable or refused.
3. **Templates now:** stamp per visit and buy X get 1 (staff-confirmed), plus birthday and
   verified-profile perks. Per paid order arrives in M8 with ordering.
4. **All plans and the trial** get loyalty; no plan check.
