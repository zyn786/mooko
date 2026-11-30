# Loyalty Engine

The engine is a ledger. `loyalty_transactions` is the source of truth;
`customer_loyalty_accounts.balance` is a cache updated in the same database
transaction by the same SECURITY DEFINER function. Nothing else writes balances.

## Award stamps — `award_stamps(p_restaurant, p_branch, p_customer, p_count, p_idem)`

```
1. caller := auth.uid(); require app.has_role(p_restaurant, {owner,manager,staff})
   and app.can_access_branch(p_restaurant, p_branch)
2. require restaurant.status = 'active'
3. program := active program of p_restaurant; require type = 'stamps'
4. if exists txn (p_restaurant, p_idem) → return it (idempotent replay)
5. account := upsert (program, customer) then SELECT … FOR UPDATE
   (also ensures customer_restaurants membership exists)
6. limits: p_count between 1 and program.stamps_per_award * N (V1: p_count = stamps_per_award);
   last earn txn older than award_cooldown_minutes;
   earn txns today (restaurant TZ) < max_awards_per_day
7. insert txn(type='earn', delta=p_count, balance_after=balance+p_count, actor, branch, idem)
8. update account balance, lifetime_earned, last_txn_at
9. if old balance < min(reward.stamps_required) <= new balance → notification "reward unlocked"
10. return { txn_id, balance, unlocked_rewards[] }
```

## Award points — `award_points(..., p_amount_minor, p_idem)`

```
points = rounding( p_amount_minor * points_per_unit / unit_amount_minor )
```
Integer arithmetic in Postgres (`bigint`); `floor` = integer division, `round` =
`(a*p + u/2) / u`, `ceil` = `(a*p + u - 1) / u`.
Reject if `p_amount_minor < min_eligible_spend_minor` or result is 0.
Example: PKR exponent 2, rule "10 points per PKR 100" → `points_per_unit = 10`,
`unit_amount_minor = 10000`. Spend PKR 1,000 = `100000` minor → `100000*10/10000 = 100`.
`amount_minor` and currency are stored on the txn for audit. Sanity cap: amount ≤
PKR 1,000,000 per award (configurable) to catch typos.

## Redeem — `redeem_reward(p_restaurant, p_branch, p_customer, p_reward, p_idem)`

```
1. auth + branch check as above; idempotent replay check
2. reward := SELECT … where id = p_reward and restaurant_id = p_restaurant
   require status='active', now() within valid_from/valid_until
3. account := SELECT … FOR UPDATE (program matches reward)
4. cost := reward.stamps_required or points_required
   require account.balance >= cost (and >= min_redeem_balance for points)
   require per-customer limit not exceeded
5. insert reward_redemptions(status='redeemed', reference, cost, redeemed_by, idem)
6. insert txn(type='redeem', delta=-cost, balance_after, redemption_id)
7. update account
8. audit + notification "reward redeemed"
```
Row lock in step 3 serialises concurrent redemptions; `check (balance >= 0)` is the
backstop; unique idempotency key prevents double submission.

## Customer pre-claim (wallet) — `claim_reward` / `confirm_redemption`

Customer taps "Use reward" → `available` redemption with 15-minute expiry and a
reference code shown big on screen; cost deducted immediately. Staff enters/scans the
reference → `confirm_redemption` → `redeemed`. Expired/cancelled → `reverse` txn
refunds. Expiry handled by pg_cron every minute.

## Adjust — `adjust_balance(p_account, p_delta, p_reason, p_idem)`

Manager/owner only; reason 3–500 chars; result must be ≥ 0; writes txn
`type='adjust'` + `audit_logs` row.

## Reverse

`cancel_redemption` writes `type='reverse'` with `reverses_txn_id` (unique → can
only be reversed once). Old txns are never modified.

## Programme versions

Rules are frozen once a programme has any txn. Edit → new version (draft) →
activate (old → retired). Accounts are per programme, so history stays coherent.
Wallet shows the active programme account first and any retired account with a
non-zero balance below it.

## Error contract

RPCs raise `P0001` with stable codes in `MESSAGE`: `not_authorized`,
`restaurant_inactive`, `program_inactive`, `wrong_program_type`, `cooldown`,
`daily_limit`, `below_min_spend`, `insufficient_balance`, `reward_unavailable`,
`reward_limit_reached`, `invalid_amount`. Server actions map these to user-facing
messages.
