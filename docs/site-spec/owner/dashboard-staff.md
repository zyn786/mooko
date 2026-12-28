# Team & devices (owner dashboard)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/dashboard/staff` | owner | complete | 2026-12-29 | all V2 flags on (port 3100); the page has no flag; with `V2_IDENTITY` it is titled "Team & devices" and adds Counter staff and Devices (flags-off state: "Team", the member list only); manager branch limits need `V2_ANALYTICS` | local test owner and manager of Caffé Praha (Growth plan, grandfathered, active, 1 branch, 3 dashboard members, 4 counter tiles, 5 devices); local test owner of Bc Cafe (Starter trial, sparse profile, no Wi-Fi); local test owner of Spec Test Cafe (Starter trial, made in Step 8b); a local account with no restaurant; the owner signed in again through the local Mailpit code for the recent-sign-in states |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/dashboard/staff/page.tsx`; team `src/features/team/components/` (`team-list.tsx`, `invite-dialog.tsx`, `branches-dialog.tsx`), actions `src/features/team/actions.ts`; counter staff and devices `src/features/identity/components/` (`counter-staff-section.tsx`, `counter-staff-list.tsx`, `add-counter-staff-dialog.tsx`, `devices-section.tsx`, `device-list.tsx`, `register-device-form.tsx`, `recent-auth-notice.tsx`) | code |
| Who can open it | owners and managers; staff-role members get the forbidden state; no restaurant → the no-restaurant state | code, browser |
| Recent sign-in | adding counter staff, changing PINs and registering a device need a sign-in in the last 15 minutes (`hasRecentAuth`, JWT claims); otherwise the page shows "Confirm it's you …" instead of those buttons | code `page.tsx:46`, browser |
| Anchor | `#devices` (old `/dashboard/settings/devices` redirects here) | code |
| Title | "Team & devices · Mooko" | browser |
| Description | "Mooko gives cafés and restaurants one beautiful digital profile — menu, Wi-Fi, reviews and feedback — behind a single QR code or NFC tap." | browser |
| Canonical | none | browser |
| Robots | noindex, nofollow | browser |
| Social image | https://www.mooko.app/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | DENY / CSP frame-ancestors 'none' | browser |

## 2. Purpose and journey

Who can use the restaurant: dashboard members (owners, managers, staff by email) and, with V2 on, counter staff who sign in with a name tile and 4-digit PIN on a registered device. Primary actions: "Invite" (owners) and "Add counter staff".

|  |  |
|---|---|
| Arrives from | Settings → Team & devices, branch cards on Profile → Locations, "Upgrade plan" notices, old `/dashboard/settings/devices` |
| Exits | "Settings" back link, "registered device" → `#devices`, "This device is registered as …" → `/staff`, "Email me a code" → the code screen and back, "Upgrade plan" → billing |

Every link on the page (390 and 1440 combined):

| Text | Goes to | Region | Opens |
|---|---|---|---|
| Dashboard home | /dashboard | other |  |
| Home | /dashboard | other |  |
| Menu | /dashboard/menu | other |  |
| QR & NFC | /dashboard/qr | other |  |
| Feedback 13 new | /dashboard/feedback | other |  |
| Orders | /dashboard/orders | other |  |
| Analytics | /dashboard/analytics | other |  |
| Loyalty | /dashboard/loyalty | other |  |
| Settings | /dashboard/settings | other |  |
| Page live | /b/cafe-praha | other | new tab |
| registered device | #devices | main |  |
| 9+ (13 unread) Feedback | /dashboard/feedback | other |  |

## 3. Layout

1. "Settings" back link, h1 "Team & devices" (flags off "Team"), description (owner: "Invite owners, managers and staff. Staff can only mark menu items sold out and read feedback."; manager: "People with access to this restaurant. Only owners can change the team."), owner's "Invite" button on the right (under the text on phones).
2. Plan-limit notice for team members (80 % amber, 100 % black).
3. **Member list** (one grouped list on phones, separate cards from 640px): email or name (+ email), " (you)", badges "Active" / "Invited" / "No access" and the branch summary ("All branches" / "<n> of <m> branches") for staff and, with analytics on, managers; on the right the role (a select for owners, plain text otherwise), a "<branch summary>" button when there is more than one branch, and "Remove access" (red) or "Restore access".
4. *(V2 identity)* **Confirm it's you** card when the sign-in is older than 15 minutes: lime shield tile, "Confirm it's you to add counter staff, change PINs or register this device", "We'll email you a sign-in code. You come straight back here.", "Email me a code".
5. *(V2)* **Counter staff** (h2): "No email: they tap their name and enter a PIN on a registered device." (link to `#devices`), "Add counter staff" (recent sign-in only); rows with the name, badges "On shift · <device>", "Locked until <time>" (amber), branch summary, buttons "Unlock", "Change PIN" (recent sign-in), "Remove"; empty: "No counter staff yet" / "Add the people who work the counter, then register the counter tablet or phone under Devices below."; footnote "Five wrong PINs lock a person for 15 minutes. You can unlock them here."
6. *(V2)* **Devices** (h2, `#devices`, 672px wide): "Counter tablets and phones where staff sign in with their name and PIN."; this browser either shows a lime link row "This device is registered as <label>" / "Open the staff sign-in screen", or (recent sign-in) the "Register this device" form; then the device list (label, " (this device)", "<branch> · " when several, "Last used <date, time>" or "Not used yet", "Remove"); empty: "No devices yet" / "Open this page on the counter tablet or phone and register it here."

Full-page screenshots are taken with the window grown to the page height, so on phones the fixed bottom tab bar sits at the very bottom of the image (on a phone it stays at the bottom of the screen) and the dashboard sidebar runs the full height at 1440. The dashboard shell (sidebar, top bar with "Page live" / trial chips, bell and profile, phone tab bar) is described in `owner/dashboard.md` and `04-navigation.md`; this file covers the page inside it.

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 2761px | none | sticky header 320×53px top 0px z30; fixed nav "Quick navigation" 320×54px bottom 0px z30 | [default-320.webp](../screenshots/owner/dashboard-staff/default-320.webp) |
| 390px | 2538px | none | sticky header 390×53px top 0px z30; fixed nav "Quick navigation" 390×54px bottom 0px z30 | [default-390.webp](../screenshots/owner/dashboard-staff/default-390.webp) |
| 768px | 1741px | none | sticky header 768×53px top 0px z30; fixed nav "Quick navigation" 768×54px bottom 0px z30 | [default-768.webp](../screenshots/owner/dashboard-staff/default-768.webp) |
| 1440px | 1643px | none | sticky aside 256×900px top 0px zauto; sticky div 1184×64px top 0px z30 | [default-1440.webp](../screenshots/owner/dashboard-staff/default-1440.webp) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| header @0/53 | aside @0/900 |
| nav "Quick navigation" @790/54 | nav "Dashboard" @120/366 |
| main @53/2485 | main @64/1579 |
| section "Counter staff" @1033/609 | section "Counter staff" @740/393 |
| section "Devices" #devices @1682/744 | section "Devices" #devices @1173/430 |

Text visible at 320 but not 1440: "9+", "unread)", "More".

Text visible at 1440 but not 320: "new", "Orders", "Analytics", "Loyalty", "Page live", "PO".

Header controls by width:

| Width | Items in order (w×h px) |
|---|---|
| 320px | Dashboard home → /dashboard (63×18) |
| 390px | Dashboard home → /dashboard (63×18) |
| 768px | Dashboard home → /dashboard (63×18) |
| 1440px | none |

## 4. Style

| Element | Sample | Font size/line-height weight | Colour | Background | Border | Radius | Padding | Shadow | Size at 390 |
|---|---|---|---|---|---|---|---|---|---|
| body | Caffé Praha Home Menu QR & NFC 9+ (13 un | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×2538 |
| main | Settings Team & devices Invite owners, m | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 24px 20px 112px | none | 390×2485 |
| h1 | Team & devices | Plus Jakarta Sans 32px/35.2px 800 ls -0.96px (1440: 30px/37.5px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×35 |
| h2 | Counter staff | Plus Jakarta Sans 18px/28px 600 ls -0.45px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×28 |
| bodyText | Invite owners, managers and staff. Staff | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×72 |
| mutedText | Invite owners, managers and staff. Staff | Inter 16px/24px 400 | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×72 |
| primaryButton | Invite | Inter 16px/24px 600 | #FFFFFF (white / --card) | #111111 (brand black / --foreground) | none | 12px | 8px 12px | none | 91×48 |
| outlineButton | Manager | Inter 16px/24px 400 (1440: 14px/20px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | 1px solid #D4D4CE (--input) | 12px | 8px 12px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 144×48 |
| textLink | registered device | Inter 15px/22px 500 (1440: 14px/20px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 125×19 |
| card | Confirm it's you to add counter staff, c | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #E7E7E3 (--border) | 16px | 16px | none | 350×210 |
| headerBar | Caffé Praha | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×53 |
| badge | Active | Inter 13px/18px 500 (1440: 12px/16px) | #111111 (brand black / --foreground) | #F0F0ED (soft / --muted) | 1px solid #000000 @0 (transparent) | 3.35544e+07px | 2px 8px | none | 57×24 |

Icons (lucide, rendered size, count at 390): layout-dashboard 24px ×1, utensils 24px ×1, qr-code 24px ×1, message-square-heart 24px ×1, ellipsis 24px ×1, chevron-left 16px ×1, user-plus 16px ×1, chevron-down 16px ×2, shield-check 20px ×1, monitor-smartphone 16px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | /logo/logo-static.svg | 512x146 | 63x18 | "Mooko" | lazy |
| img | /logo/logo.svg |  | 0x0 | "Mooko" | lazy |
| img | https://res.cloudinary.com/zd63ua5u/image/upload/f_auto,q_auto,c_fill,w_72,h_72,g_auto/v1796484336/mooko/restaurants/d9b | 72x72 | 0x0 | "" (decorative) |  |

Motion at 390 (computed after load): `div.rise.mb-6.flex` rise 0.62s cubic-bezier(0.2, 0, 0, 1) ×1. Transitions: opacity, background-color, box-shadow 0.12s, 0.12s, 0.12s ease-out, ease-out, ease-out (20); color, background-color, border-color, outline-color, text-d 0.2s cubic-bezier(0.4, 0, 0.2, 1) (5); color, box-shadow 0.15s cubic-bezier(0.4, 0, 0.2, 1) (7). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- Caffé Praha

**main**

- Settings
- Team & devices
- Invite owners, managers and staff. Staff can only mark menu items sold out and read feedback.
- Invite
- praha.owner@example.test (you)
- Active
- Owner
- praha.manager@example.test
- Active
- All branches
- Manager
- Remove access
- praha.staff@example.test
- Active
- All branches
- Staff
- Remove access
- Confirm it's you to add counter staff, change PINs or register this device
- We'll email you a sign-in code. You come straight back here.
- Email me a code
- Counter staff
- No email: they tap their name and enter a PIN on a registered device.
- Ayesha
- Remove
- Counter A
- Remove
- Perf Check
- Remove
- Score Check
- Remove
- Five wrong PINs lock a person for 15 minutes. You can unlock them here.
- Devices
- Counter tablets and phones where staff sign in with their name and PIN.
- Spec counter
- Last used 19 Dec, 1:26 am
- Remove
- Scoreboard check
- Last used 18 Dec, 2:57 am
- Remove
- Perf check
- Last used 18 Dec, 2:39 am
- Remove
- Perf check
- Last used 18 Dec, 2:36 am
- Remove
- Front counter (local test)
- Last used 17 Dec, 6:11 pm
- Remove

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- People with access to this restaurant. Only owners can change the team.
- manager
- staff
- PM
- Spec Test Cafe
- Spec Tester
- spec.reg@example.test
- No counter staff yet
- Add the people who work the counter, then register the counter tablet or phone under Devices below.
- No devices yet
- Open this page on the counter tablet or phone and register it here.
- Free trial: 21 days left
- ST
- Invite a team member
- They sign in with this email using a one-time code. Access starts after their first sign-in.
- Email
- Name (optional)
- Role
- Managers run the profile, menu and day-to-day operations.
- Send invitation
- Cancel
- Close
- Owner
- 's access?
- They will immediately lose access to this restaurant's dashboard. You can restore access later.
- Their tile disappears from every counter device and any open shift ends now. To bring them back, add
- Anyone signed in on it is signed out now, and staff can no longer sign in there. Do this straight aw
- Main branch ·
- Branches for
- Leave everything unticked to cover all branches.
- Main branch
- Spec test branch (local)
- Save branches
- You've used all 3 team members on your plan
- Everything you have keeps working. To add more team members, upgrade your plan.
- Upgrade plan
- Add counter staff
- Change PIN
- Register this device
- Do this on the counter tablet or phone itself, signed in as you. Then sign out: the device stays reg
- /staff
- Device name
- For example: Front counter tablet
- No email needed. They tap their name on a registered device and enter their PIN. Tell them the PIN i
- Name on the tile
- 4-digit PIN
- Not 1234, 0000, 1212 or a year. Each person here needs a different PIN.
- Add
- New PIN for
- Their current shift ends and the old PIN stops working.
- Save PIN
- No restaurant linked yet
- Register your restaurant to get started, or wait for an invitation from your team.
- Register your restaurant
- SN
- Team

**aria-labels**: `a: Dashboard home`, `nav: Quick navigation`, `a: Dashboard home`, `nav: Dashboard`, `ul: Status`, `button: 13 new feedback`, `button: Account menu`, `button: Role for praha.manager@example.test`, `button: Role for praha.staff@example.test`, `section: Notifications alt+T`

**Alt texts**: "Mooko", "Mooko", ""

**Placeholders**: none

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Dashboard home | link | header | always | navigates to `/dashboard` | 63×18 | 92×24 |
| Home | link | other | always | navigates to `/dashboard` | 75×49 | 231×44 |
| Menu | link | other | always | navigates to `/dashboard/menu` | 75×49 | 231×44 |
| QR & NFC | link | other | always | navigates to `/dashboard/qr` | 75×49 | 231×44 |
| 9+ (13 unread) Feedback | link | other | always | navigates to `/dashboard/feedback` | 75×49 | hidden |
| More | button | other | always |  | 75×49 | hidden |
| Settings | link | main | always | navigates to `/dashboard/settings` | 87×44 | 231×44 |
| Invite | button | main | always | opens "Invite a team member" | 91×48 | 91×44 |
| Manager | combobox | main | always |  | 144×48 | 144×36 |
| Remove access | button | main | always | opens the confirm | 153×44 | 153×44 |
| Staff | combobox | main | always |  | 144×48 | 144×36 |
| Email me a code | button | main | always | `confirmIdentityAction`: emails a sign-in code and goes to the code screen, returning to `/dashboard/staff`; errors "Too many codes sent. Please wait a few minutes.", "Too many emails sent. Please wait a minute and try again.", "We couldn't send the code right now. Please try again." | 316×48 | 144×44 |
| registered device | link | main | always | jumps to `#devices` | 125×19 | 116×17 |
| Remove | button | main | always | counter staff or device confirm | 94×44 | 94×44 |
| Feedback 13 new | link | other | 1440 only | navigates to `/dashboard/feedback` | hidden | 231×44 |
| Orders | link | other | 1440 only | navigates to `/dashboard/orders` | hidden | 231×44 |
| Analytics | link | other | 1440 only | navigates to `/dashboard/analytics` | hidden | 231×44 |
| Loyalty | link | other | 1440 only | navigates to `/dashboard/loyalty` | hidden | 231×44 |
| Page live | link | other | 1440 only | navigates to `/b/cafe-praha` | hidden | 107×36 |
| 13 | button | other | 1440 only |  | hidden | 44×44 |
| PO | button | other | 1440 only |  | hidden | 44×44 |

Role required: owner for the member list; owner or manager for counter staff and devices (`staff.manage`). Keyboard: links and buttons activate with Enter (buttons also Space); no custom key handling in the page code.

## 7. Forms

**Invite a team member** (`inviteMemberSchema`): Email (required, `emailSchema`), Name (optional) (up to 120), Role (select Manager / Staff / Owner, default Manager) with a hint per role: "Managers run the profile, menu and day-to-day operations." / "Staff can only mark menu items sold out and read feedback (no guest contact details)." / "Owners have full access, including team and ownership." Server: `can_manage_team` check first, 20 invitations per hour per user ("Too many invitations. Try again later."), account created if needed, RPC `add_member`, invite email. Toast "Invitation emailed to <email>." or, when email is not set up, "<email> was added. Share the sign-in link with them." and the dialog switches to a read-only "Sign-in link" field with "Copy" / "Copied" and "Done".

**Add counter staff** (recent sign-in): "Name on the tile" (required, up to 40), "4-digit PIN" (hint "Not 1234, 0000, 1212 or a year. Each person here needs a different PIN."; the identity engine refuses weak or reused PINs with its own message), Branches checkboxes when there is more than one branch ("Leave everything unticked to allow every branch."). Fields are controlled, so a refused PIN keeps the name.

**New PIN for <name>**: "4-digit PIN"; "Save PIN" is disabled until four digits; "Enter 4 digits." on a bad value.

**Register this device** (recent sign-in, shown on a browser that is not registered): "Device name" (required, up to 40, hint "For example: Front counter tablet"), Branch select when several; when this browser belongs to another restaurant: "This browser is registered for <restaurant>. Registering it here replaces that."

**Branches for <name>**: checkboxes per branch; all ticked is stored as none (= all branches); "Save branches" → "Branches updated."

Nothing was submitted in this capture.

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /dashboard/staff | Team & devices | [default-320.webp](../screenshots/owner/dashboard-staff/default-320.webp), [default-390.webp](../screenshots/owner/dashboard-staff/default-390.webp), [default-768.webp](../screenshots/owner/dashboard-staff/default-768.webp), [default-1440.webp](../screenshots/owner/dashboard-staff/default-1440.webp) |
| manager | 390, 1440 | 200 /dashboard/staff | Team & devices | [manager-390.webp](../screenshots/owner/dashboard-staff/manager-390.webp), [manager-1440.webp](../screenshots/owner/dashboard-staff/manager-1440.webp) |
| new-cafe | 320, 390, 1440 | 200 /dashboard/staff | Team & devices | [new-cafe-320.webp](../screenshots/owner/dashboard-staff/new-cafe-320.webp), [new-cafe-390.webp](../screenshots/owner/dashboard-staff/new-cafe-390.webp), [new-cafe-1440.webp](../screenshots/owner/dashboard-staff/new-cafe-1440.webp) |
| invite-dialog | 390, 1440 | 200 /dashboard/staff | Team & devices | [invite-dialog-390.webp](../screenshots/owner/dashboard-staff/invite-dialog-390.webp), [invite-dialog-1440.webp](../screenshots/owner/dashboard-staff/invite-dialog-1440.webp) |
| role-menu | 390, 1440 | 200 /dashboard/staff (opened the role list (nothing chosen)) | Team & devices | [role-menu-390.webp](../screenshots/owner/dashboard-staff/role-menu-390.webp), [role-menu-1440.webp](../screenshots/owner/dashboard-staff/role-menu-1440.webp) |
| remove-access-confirm | 390, 1440 | 200 /dashboard/staff | Team & devices | [remove-access-confirm-390.webp](../screenshots/owner/dashboard-staff/remove-access-confirm-390.webp), [remove-access-confirm-1440.webp](../screenshots/owner/dashboard-staff/remove-access-confirm-1440.webp) |
| remove-counter-staff-confirm | 390, 1440 | 200 /dashboard/staff (opened Remove for a local test tile (not confirmed)) | Team & devices | [remove-counter-staff-confirm-390.webp](../screenshots/owner/dashboard-staff/remove-counter-staff-confirm-390.webp), [remove-counter-staff-confirm-1440.webp](../screenshots/owner/dashboard-staff/remove-counter-staff-confirm-1440.webp) |
| remove-device-confirm | 390, 1440 | 200 /dashboard/staff (opened Remove for a local test device (not confirmed)) | Team & devices | [remove-device-confirm-390.webp](../screenshots/owner/dashboard-staff/remove-device-confirm-390.webp), [remove-device-confirm-1440.webp](../screenshots/owner/dashboard-staff/remove-device-confirm-1440.webp) |
| two-branches | 390, 1440 | 200 /dashboard/staff | Team & devices | [two-branches-390.webp](../screenshots/owner/dashboard-staff/two-branches-390.webp), [two-branches-1440.webp](../screenshots/owner/dashboard-staff/two-branches-1440.webp) |
| branches-dialog | 390, 1440 | 200 /dashboard/staff | Team & devices | [branches-dialog-390.webp](../screenshots/owner/dashboard-staff/branches-dialog-390.webp), [branches-dialog-1440.webp](../screenshots/owner/dashboard-staff/branches-dialog-1440.webp) |
| team-limit | 390, 1440 | 200 /dashboard/staff | Team & devices | [team-limit-390.webp](../screenshots/owner/dashboard-staff/team-limit-390.webp), [team-limit-1440.webp](../screenshots/owner/dashboard-staff/team-limit-1440.webp) |
| recent-sign-in | 390, 1440 | 200 /dashboard/staff | Team & devices | [recent-sign-in-390.webp](../screenshots/owner/dashboard-staff/recent-sign-in-390.webp), [recent-sign-in-1440.webp](../screenshots/owner/dashboard-staff/recent-sign-in-1440.webp) |
| add-counter-staff-dialog | 390, 1440 | 200 /dashboard/staff | Team & devices | [add-counter-staff-dialog-390.webp](../screenshots/owner/dashboard-staff/add-counter-staff-dialog-390.webp), [add-counter-staff-dialog-1440.webp](../screenshots/owner/dashboard-staff/add-counter-staff-dialog-1440.webp) |
| change-pin-dialog | 390, 1440 | 200 /dashboard/staff | Team & devices | [change-pin-dialog-390.webp](../screenshots/owner/dashboard-staff/change-pin-dialog-390.webp), [change-pin-dialog-1440.webp](../screenshots/owner/dashboard-staff/change-pin-dialog-1440.webp) |
| no-restaurant | 390, 1440 | 200 /dashboard/staff |  | [no-restaurant-390.webp](../screenshots/owner/dashboard-staff/no-restaurant-390.webp), [no-restaurant-1440.webp](../screenshots/owner/dashboard-staff/no-restaurant-1440.webp) |
| flags-off | 390, 1440 | 200 /dashboard/staff | Team | [flags-off-390.webp](../screenshots/owner/dashboard-staff/flags-off-390.webp), [flags-off-1440.webp](../screenshots/owner/dashboard-staff/flags-off-1440.webp) |

| State | What shows | Source |
|---|---|---|
| owner, sign-in older than 15 minutes (default) | member list with selects and Remove access; "Confirm it's you" card; counter staff and devices with Remove only | browser |
| owner, recent sign-in | "Add counter staff", "Change PIN" on each tile, the "Register this device" form (state recent-sign-in) | browser |
| manager | member list read-only (role as text, no Invite, no Remove access), counter staff and devices as for the owner (state manager) | browser |
| new café | only the owner ("Spec Tester (you)"), empty counter staff and devices (state new-cafe) | browser |
| two branches | branch summary buttons on the manager and staff rows (state two-branches; invented branch deleted after) | browser |
| team limit reached | "You've used all 3 team members on your plan" / "Everything you have keeps working. To add more team members, upgrade your plan." (state team-limit) | browser |
| invited member | badge "Invited" until their first sign-in (not rendered) | code `team-list.tsx:25` |
| removed member | badge "No access", faded, "Restore access" (not rendered) | code |
| locked / on-shift tile | "Locked until <time>" + "Unlock"; "On shift · <device>" (not rendered: no tile is locked or on shift locally) | code `counter-staff-list.tsx:73-82` |
| this browser registered | "This device is registered as <label>" → `/staff` (not rendered: the capture browser holds no device cookie) | code `devices-section.tsx:39-53` |
| no restaurant | "No restaurant linked yet" / "Register your restaurant to get started, or wait for an invitation from your team." / "Register your restaurant" → `/onboarding` (Super Admin accounts get "Open Super Admin" instead), no h1 (state no-restaurant) | browser |
| flags off | h1 "Team", member list only (state flags-off) | browser |

### Tabs, dialogs, sheets, menus and confirmations

Each one below is its own entry. Copy is verbatim; `<…>` marks a value that changes.

#### Dialog: Invite a team member

| Item | Value |
|---|---|
| Kind | dialog |
| Opened by | "Invite" (owner) |
| Title | "Invite a team member" |
| Text | "They sign in with this email using a one-time code. Access starts after their first sign-in." |
| Fields | Email, Name (optional), Role |
| Buttons | "Send invitation"; close |
| Result | see Forms |
| Roles | owner |
| Evidence | browser: [invite-dialog-390](../screenshots/owner/dashboard-staff/invite-dialog-390.webp), [invite-dialog-1440](../screenshots/owner/dashboard-staff/invite-dialog-1440.webp) |

#### Select: Role for <member>

| Item | Value |
|---|---|
| Kind | listbox |
| Opened by | the role select on another member's row (owner) |
| Title | none |
| Text | Owner, Manager, Staff |
| Fields | none |
| Buttons | none |
| Result | applies at once, "Role updated." |
| Roles | owner |
| Evidence | browser: [role-menu-390](../screenshots/owner/dashboard-staff/role-menu-390.webp), [role-menu-1440](../screenshots/owner/dashboard-staff/role-menu-1440.webp) |

#### Confirm: Remove <member>'s access?

| Item | Value |
|---|---|
| Kind | alert dialog |
| Opened by | "Remove access" |
| Title | "Remove <name>'s access?" |
| Text | "They will immediately lose access to this restaurant's dashboard. You can restore access later." |
| Fields | none |
| Buttons | Cancel; Remove access |
| Result | "Access removed." |
| Roles | owner |
| Evidence | browser: [remove-access-confirm-390](../screenshots/owner/dashboard-staff/remove-access-confirm-390.webp), [remove-access-confirm-1440](../screenshots/owner/dashboard-staff/remove-access-confirm-1440.webp) |

#### Dialog: Branches for <member>

| Item | Value |
|---|---|
| Kind | dialog |
| Opened by | the branch-summary button (more than one branch) |
| Title | "Branches for <name>" |
| Text | staff: "Leave everything unticked to cover all branches."; managers: "Managers see guest and loyalty numbers only for these branches. Leave everything unticked for all branches." |
| Fields | one checkbox per branch |
| Buttons | "Save branches" |
| Result | "Branches updated." |
| Roles | owner |
| Evidence | browser: [branches-dialog-390](../screenshots/owner/dashboard-staff/branches-dialog-390.webp), [branches-dialog-1440](../screenshots/owner/dashboard-staff/branches-dialog-1440.webp) |

#### Dialog: Add counter staff

| Item | Value |
|---|---|
| Kind | dialog |
| Opened by | "Add counter staff" (recent sign-in) |
| Title | "Add counter staff" |
| Text | "No email needed. They tap their name on a registered device and enter their PIN. Tell them the PIN in person." |
| Fields | Name on the tile, 4-digit PIN, Branches |
| Buttons | "Add" |
| Result | toast from the engine, dialog closes |
| Roles | owner and manager |
| Evidence | browser: [add-counter-staff-dialog-390](../screenshots/owner/dashboard-staff/add-counter-staff-dialog-390.webp), [add-counter-staff-dialog-1440](../screenshots/owner/dashboard-staff/add-counter-staff-dialog-1440.webp) |

#### Dialog: New PIN for <name>

| Item | Value |
|---|---|
| Kind | dialog |
| Opened by | "Change PIN" (recent sign-in) |
| Title | "New PIN for <name>" |
| Text | "Their current shift ends and the old PIN stops working." |
| Fields | 4-digit PIN |
| Buttons | "Save PIN" |
| Result | none |
| Roles | owner and manager |
| Evidence | browser: [change-pin-dialog-390](../screenshots/owner/dashboard-staff/change-pin-dialog-390.webp), [change-pin-dialog-1440](../screenshots/owner/dashboard-staff/change-pin-dialog-1440.webp) |

#### Confirm: Remove <counter staff>?

| Item | Value |
|---|---|
| Kind | alert dialog |
| Opened by | "Remove" on a tile |
| Title | "Remove <name>?" |
| Text | "Their tile disappears from every counter device and any open shift ends now. To bring them back, add them again." |
| Fields | none |
| Buttons | Cancel; Remove |
| Result | none |
| Roles | owner and manager |
| Evidence | browser: [remove-counter-staff-confirm-390](../screenshots/owner/dashboard-staff/remove-counter-staff-confirm-390.webp), [remove-counter-staff-confirm-1440](../screenshots/owner/dashboard-staff/remove-counter-staff-confirm-1440.webp) |

#### Confirm: Remove <device>?

| Item | Value |
|---|---|
| Kind | alert dialog |
| Opened by | "Remove" on a device |
| Title | "Remove <label>?" |
| Text | "Anyone signed in on it is signed out now, and staff can no longer sign in there. Do this straight away if a device is lost." |
| Fields | none |
| Buttons | Cancel; Remove |
| Result | none |
| Roles | owner and manager |
| Evidence | browser: [remove-device-confirm-390](../screenshots/owner/dashboard-staff/remove-device-confirm-390.webp), [remove-device-confirm-1440](../screenshots/owner/dashboard-staff/remove-device-confirm-1440.webp) |

## 9. Data in

`getTeam` (members with email, name, role, status, branch ids), `getBranches`, `getPlanUsage`, `hasRecentAuth`; with identity on, `listCounterStaff` (name, branches, lock, open shift device) and `listDevices` + `getCounterDevice` (this browser's device cookie). Times are shown in Asia/Karachi.

## 10. Data out and side effects

Team: RPCs `add_member`, `update_member_role`, `set_member_active`, `set_member_branches` (each re-checks the caller) and the invite email (`sendEmail`; not sent locally). Identity engine (re-checks role, recent sign-in and device inside the RPCs): add counter staff, set PIN (HMAC with `STAFF_PIN_PEPPER`), unlock, remove (ends any open shift), register device (sets the device cookie), revoke device (signs out anyone on it). Nothing was changed through the page in this capture.

## 11. Roles

Owner: manages members and counter staff/devices. Manager: sees members read-only (browser) and manages counter staff and devices (`staff.manage`). Staff-role members: forbidden. Changing roles and inviting owners is checked again by `can_manage_team` and the RPCs.

## 12. Accessibility

Heading order (390): h1 "Team & devices" → h2 "Counter staff" → h2 "Devices".

Landmarks: header, nav "Quick navigation", main, section "Counter staff", section "Devices".

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | Dashboard home | outline 1px #111111 @0.5 |
| 2 | a | Home | outline 1px #111111 @0.5 |
| 3 | a | Menu | outline 1px #111111 @0.5 |
| 4 | a | QR & NFC | outline 1px #111111 @0.5 |
| 5 | a | 9+ (13 unread) Feedback | outline 1px #111111 @0.5 |
| 6 | button | More | outline 1px #111111 @0.5 |
| 7 | a | Settings | outline 1px #111111 @0.5 |
| 8 | button | Invite | shadow #111111 @0.5 0px 0px 0px 3px, |
| 9 | button | Manager | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 10 | button | Remove access | shadow #111111 @0.5 0px 0px 0px 3px, |
| 11 | button | Staff | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 12 | button | Remove access | shadow #111111 @0.5 0px 0px 0px 3px, |
| 13 | button | Email me a code | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 14 | a | registered device | outline 1px #111111 @0.5 |
| 15 | button | Remove | shadow #111111 @0.5 0px 0px 0px 3px, |
| 16 | button | Remove | shadow #111111 @0.5 0px 0px 0px 3px, |
| 17 | button | Remove | shadow #111111 @0.5 0px 0px 0px 3px, |
| 18 | button | Remove | shadow #111111 @0.5 0px 0px 0px 3px, |
| 19 | button | Remove | shadow #111111 @0.5 0px 0px 0px 3px, |
| 20 | button | Remove | shadow #111111 @0.5 0px 0px 0px 3px, |
| 21 | button | Remove | shadow #111111 @0.5 0px 0px 0px 3px, |
| 22 | button | Remove | shadow #111111 @0.5 0px 0px 0px 3px, |
| 23 | button | Remove | shadow #111111 @0.5 0px 0px 0px 3px, |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.83 | yes | #DC2626 (hard-coded) | #FFFFFF (white / --card) | 16px / 600 | Remove access | 11 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 500 | Settings | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 16px / 400 | Invite owners, managers and staff. Staff can only | 1 |
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 15px / 400 | No email: they tap their name and enter a PIN on a | 3 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 12px / 600 | Home | 6 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 17px / 600 | (you) | 1 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 15px / 400 | We'll email you a sign-in code. You come straight | 6 |
| 16.54 | yes | #111111 (brand black / --foreground) | #F0F0ED (soft / --muted) | 13px / 500 | Active | 3 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 17px / 700 | Caffé Praha | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 32px / 800 | Team & devices | 1 |

Controls under 44px in either dimension at 390: "Dashboard home" 63×18, "registered device" 125×19 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

Only the local database was changed for states, and every change was put back after its capture (invented rows marked "Spec test" or "SPEC-TEST-"). Nothing was saved through the page: forms were filled and checked on the client, dialogs were opened and closed without confirming, and "Sign out of all devices" and "Email me a code" were never pressed.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 132 ms on p "Invite owners, managers and staff. Staff can only mark menu"; 1440px 152 ms on p "Invite owners, managers and staff. Staff can only mark menu".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 0sr43olfo6l6t.js 35, 030f994j92nzr.js 31, 0r6457oxkpmpf.js 16, 3l7xyu20gtf0k.js 13, 3-ia0p6wn6ckz.js 12.

## 14. Tests

`tests/e2e/staff.spec.ts`, `tests/e2e/plan-limits.spec.ts`, `tests/unit/identity.test.ts` (PIN rules, lockout, device revocation), `supabase/tests/rpc_team_smoke.sql`, `supabase/tests/identity_smoke.sql`.

## 15. Known issues and open questions

- Choosing a new role in the select applies it at once with no confirmation, including making someone an Owner (code `team-list.tsx:79-84`).
- Removing counter staff and devices needs no recent sign-in, while adding staff, changing PINs and registering a device do (browser, default; code).
- At 1440 the Devices section is 672px wide while the member list and Counter staff fill the column (browser).
- Two devices can have the same name (local test data shows "Perf check" twice), and the list gives no other way to tell them apart besides the last-used time (browser).
- With no restaurant the page has no h1 (browser, state no-restaurant).
