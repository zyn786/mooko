# UI/UX spec — gap analysis (2026-12-01)

Compares `docs/UI_UX_SPEC.md` with the app after Phase 9. ✅ done · 🟡 partly · ❌ missing.
Proposed delivery follows the spec's own order (§13).

## Already aligned
No loyalty anywhere ✅ · brand palette/typography ✅ (secondary text adjusted for WCAG) ·
installable PWA, offline, update prompt, install guide ✅ · responsive 320–1440 with
overflow tests ✅ · QR/NFC stable destinations ✅ · private feedback separate from Google ✅ ·
no fake analytics ✅ · Super Admin MFA ✅.

## Step A — Customer experience (spec Phase 2, "most important")
| Spec | Status | Work |
|---|---|---|
| Profile: header logo/name/location/open status | ✅ | — |
| Hero **View Menu** button | ❌ | add |
| Quick actions exactly **Menu · Wi-Fi · Location · Feedback** | 🟡 (6 tiles) | restructure; Call/WhatsApp/Website move to Contact section |
| Featured menu items section | ❌ | `menu_items.is_featured` + section |
| Google Reviews section | 🟡 (tile) | dedicated section |
| Location (address, map preview, Open in Google Maps) | 🟡 | location sheet/section; static map preview only if a keyless option exists, otherwise address card + button |
| Wi-Fi sheet: security type, instructions, Copy Password primary, Done | 🟡 | adjust |
| Menu: **search**, item details, featured, empty category, search/no-results states | ❌ search/details/featured | add (client-side search over cached menu) |
| Menu item details (large image) | ❌ | sheet / page |
| Feedback copy: "How was your visit?", "Send Feedback", privacy sentence | 🟡 | copy update |

## Step B — Restaurant dashboard (Phase 3)
| Spec | Status | Work |
|---|---|---|
| Top bar: title, branch selector, notifications, profile menu | ❌ | add (notifications = new feedback for V1) |
| Overview: menu-item count, active branches, feedback trend chart, recent activity, quick actions | 🟡 | add |
| Profile: grouped sections, country, **public preview** | 🟡 | regroup + preview panel |
| Branches: staff count | ❌ | needs branch assignment (see decision 2) |
| Menu overview + `/menu/categories` (with image) + `/menu/items` searchable table + **duplicate** | 🟡 (single editor) | split into three routes |
| Feedback search | ❌ | add |
| QR: logo/name, **Print** table-stand layout | ❌ print | printable card page |
| Analytics: popular categories "where reliably tracked" | ❌ | needs category-view events; otherwise omit |
| Staff: **STAFF role + branch assignment** | ❌ (V1 hid staff) | decision 2 |
| Settings: Privacy section | ❌ | add (analytics disclosure, data export later) |

## Step C — Super Admin (Phase 4)
Sidebar layout, search, notifications ❌ · overview total branches + registration charts ❌ ·
create restaurant: phone, country, city, initial branch, initial status ❌ · detail page tabs
🟡 · subscriptions page ❌ · activity page ❌ · audit "request reference" (column exists,
not populated) ❌ · settings ❌ · **customers** — see decision 3.

## Step D — Auth & onboarding (Phase 5)
`/register` + 8-step restaurant onboarding ❌ — conflicts with decision D4 (admin-created
restaurants only). Email verification screen ✅ (code entry). See decision 1.

## Step E — Marketing site (Phase 6)
Home sections (demo phone mockup, how it works, showcases, benefits, FAQ, CTA) 🟡 ·
new hero copy ❌ · `/how-it-works`, `/features`, `/pricing` (render from `plans` table),
`/about` ❌ · `/contact` form (store + email) 🟡 (mailto only) · `/privacy`, `/terms` ❌
(privacy page also needed for the analytics disclosure).

## Decisions taken (2026-12-01)
1 → **self-signup, admin approves** (D18) · 2 → **staff: menu availability + feedback for
assigned branches** (D19) · 3 → **hide Customers until V2** (D20).

## Product decisions (as asked)
1. **Self-service signup.** Spec adds `/register` + onboarding wizard; V1 currently lets
   only Super Admin create restaurants (D4). Options: (a) self-signup → restaurant starts
   *pending*, admin approves before it goes live; (b) keep admin-only, `/register` becomes a
   "request access" form.
2. **STAFF role in V1.** Spec lists OWNER/MANAGER/STAFF with branch assignment. What can
   staff do without loyalty? Proposed: mark menu items available/unavailable and view
   feedback for their branch; no profile/team/settings.
3. **Super Admin "Customers".** V1 has no customer accounts (browsing is anonymous), so
   there are no customer records. Proposed: omit the page and "Total customers" metric until
   V2, rather than show empty or invented numbers.
