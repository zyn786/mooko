# UI/UX spec — gap analysis

Compares `docs/UI_UX_SPEC.md` with the app. ✅ done · 🟡 partly · ❌ missing · ⏭ deliberately
omitted. First written 2026-12-01 (after Phase 9); **re-audited 2026-12-07** against the code
on `production-readiness` (`9cb71d7`) and full-page screenshots at 320/375/768/1440.

## Summary (2026-12-07)

**Update 2026-12-08:** gaps 1–7 built (top bar = bell + account menu, no branch selector per
owner; feedback bars inside the Home "Latest feedback" card; Settings → Privacy & data; staff
count per branch; admin branches + sign-up chart; admin create phone/city/address/approve; audit
request reference). Gap 8 was not a gap: the one-page site is a recorded decision.

Steps A (guest), D (auth/onboarding) and most of B/C/E are done. Remaining V1 gaps, all small
or optional:

| # | Gap | Area | Size |
|---|---|---|---|
| 1 | Dashboard top bar: branch selector, notifications, profile menu | B | M |
| 2 | Overview: feedback trend chart + recent activity | B | S–M |
| 3 | Branches: staff count per branch | B | S |
| 4 | Settings: Privacy section (analytics disclosure) | B | S |
| 5 | Admin overview: total branches + registrations chart | C | S–M |
| 6 | Admin create restaurant: phone, city, initial branch, initial status | C | M |
| 7 | Audit log "request reference" (`audit_logs.request_id` exists, never written) | C | S |
| 8 | ~~Marketing: `/features`, `/about` pages~~ ⏭ one-page site by design (`docs/DESIGN_SYSTEM.md` §19); those URLs 308 to home sections | E | — |

Owner decisions that changed the spec: menu stays one editor (menu-builder redesign reverted,
see `backup/menu-builder-redesign`); analytics "popular categories" omitted (no reliable
category-view events); Customers hidden until V2 (D20).

## Already aligned
No loyalty anywhere ✅ · brand palette/typography ✅ (`docs/DESIGN_BASE.md`) · installable
PWA, offline, update prompt, install guide ✅ · responsive 320–1440, no horizontal overflow on
any page (screenshot audit 2026-12-07) ✅ · QR/NFC stable destinations ✅ · private feedback
separate from Google ✅ · no fake analytics ✅ · Super Admin MFA ✅.

## Step A — Customer experience
| Spec | Status | Notes |
|---|---|---|
| Profile header: logo/name/location/open status | ✅ | |
| Hero **View Menu** button | ✅ | lime primary card |
| Quick actions Menu · Wi-Fi · Location · Feedback | ✅ | Wi-Fi, Feedback, Google review, Directions & contact tiles |
| Featured menu items | ✅ | `FeaturedCarousel` in menu browser |
| Google Reviews section | 🟡 | tile with rating, not a full section — accepted |
| Location: address + Open in Google Maps | ✅ | Directions & contact tile → maps link (no map preview: needs a key) |
| Wi-Fi sheet: security type, Copy password | ✅ | |
| Menu search, item details, featured, empty/no-results | ✅ | `menu-browser.tsx`, `item-sheet.tsx` |
| Feedback copy ("How was your visit?", private note) | ✅ | |

## Step B — Restaurant dashboard
| Spec | Status | Notes |
|---|---|---|
| Top bar: title, branch selector, notifications, profile menu | ❌ | restaurant switcher + sign-out in sidebar; feedback count badge in nav. Gap #1 |
| Overview: menu-item count, branches, quick actions | ✅ | |
| Overview: feedback trend chart, recent activity | ❌ | shows latest 3 feedback instead. Gap #2 |
| Profile: grouped sections, public preview | ✅ | tabs/collapsible sections, `LivePreview` |
| Branches: staff count | ❌ | branch assignment exists (`set_member_branches`). Gap #3 |
| Menu: categories/items/duplicate | ✅ / ⏭ | duplicate ✅; split into 3 routes ⏭ (owner kept single editor) |
| Feedback search | ✅ | |
| QR: print table-stand layout | ✅ | `/dashboard/qr/print` |
| Analytics: popular categories | ⏭ | no reliable category-view events |
| Staff role + branch assignment | ✅ | D19 |
| Settings: Privacy section | ❌ | Gap #4 |

## Step C — Super Admin
Sidebar + search ✅ · inbox (notifications) ✅ · subscriptions ✅ · payments + payment settings
✅ · plans ✅ · audit log (activity) ✅ · detail page ✅ · Customers ⏭ (D20) ·
overview total branches + registrations chart ❌ (gap #5) · create restaurant extra fields ❌
(form is name + category + owner; gap #6) · audit request reference ❌ (gap #7).

## Step D — Auth & onboarding
`/register` self-signup with trial ✅ (D18, D26) · email code verification ✅ · forgot
password ✅ · onboarding ✅.

## Step E — Marketing site
Home with how-it-works, FAQ, demo, contact form (stored + emailed) ✅ · `/pricing` from the
`plans` table ✅ · `/privacy`, `/terms` ✅ · Mooko brand page `/b/mooko` ✅ ·
separate `/features`, `/about` ⏭ — one-page site by design (`docs/DESIGN_SYSTEM.md` §19, `next.config.ts` redirects to `/#features`, `/#about`).

## Decisions taken (2026-12-01)
1 → **self-signup, admin approves** (D18; later auto-publish with trial, D26) · 2 → **staff:
menu availability + feedback for assigned branches** (D19) · 3 → **hide Customers until V2** (D20).
